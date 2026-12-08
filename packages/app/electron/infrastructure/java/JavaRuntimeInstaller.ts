import { join } from 'path'
import { existsSync } from 'fs'
import { writeFile } from 'fs/promises'
import { fetchJavaRuntimeManifest, installJavaRuntimeTask } from '@xmcl/installer'
import { downloadDispatcher } from '../net/download-dispatcher'

export class JavaRuntimeInstallError extends Error {
  constructor(
    readonly component: string,
    cause: unknown,
  ) {
    super(`No se pudo instalar Java (${component}): ${describeCause(cause)}`)
    this.name = 'JavaRuntimeInstallError'
  }
}

const INSTALL_MARKER = '.mcmm-installed'

/** AggregateError trae el mensaje vacío: se muestran los primeros errores de archivo. */
function describeCause(cause: unknown): string {
  if (cause instanceof AggregateError) {
    const first = cause.errors.slice(0, 2).map(e => (e instanceof Error ? e.message : String(e)))
    return `${cause.errors.length} archivos fallaron (${first.join('; ')})`
  }
  return cause instanceof Error ? cause.message : String(cause)
}

/** Ruta del ejecutable dentro de un runtime de Mojang ya descomprimido. */
export function javaExecutablePath(runtimeDir: string, platform: NodeJS.Platform = process.platform): string {
  switch (platform) {
    case 'win32':
      // javaw evita que se abra una consola junto al juego
      return join(runtimeDir, 'bin', 'javaw.exe')
    case 'darwin':
      return join(runtimeDir, 'jre.bundle', 'Contents', 'Home', 'bin', 'java')
    default:
      return join(runtimeDir, 'bin', 'java')
  }
}

/**
 * Descarga los runtimes de Java que publica Mojang (los mismos que usa el launcher oficial),
 * uno por "component" (java-runtime-delta, java-runtime-gamma, jre-legacy...).
 */
export class JavaRuntimeInstaller {
  constructor(private readonly runtimesRoot: string) {}

  async ensure(component: string): Promise<string> {
    const runtimeDir = join(this.runtimesRoot, component)
    const executable = javaExecutablePath(runtimeDir)
    // Solo el marcador prueba que terminó: una descarga cortada deja javaw.exe sin sus DLLs
    const marker = join(runtimeDir, INSTALL_MARKER)
    if (existsSync(marker) && existsSync(executable)) return executable

    try {
      const manifest = await fetchJavaRuntimeManifest({ target: component })
      await installJavaRuntimeTask({ destination: runtimeDir, manifest, dispatcher: downloadDispatcher }).startAndWait()
    } catch (error) {
      throw new JavaRuntimeInstallError(component, error)
    }

    if (!existsSync(executable)) {
      throw new JavaRuntimeInstallError(component, new Error(`no se encontró ${executable}`))
    }
    await writeFile(marker, new Date().toISOString(), 'utf-8')
    return executable
  }
}
