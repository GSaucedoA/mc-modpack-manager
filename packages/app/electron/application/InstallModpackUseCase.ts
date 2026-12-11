import { basename, join } from 'path'
import type { ManifestVersion, ManifestMod } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import { ManualDownloadRequiredError, type ModUrlResolverPort } from './ModUrlResolver'

export type { ModUrlResolverPort }

export interface InstallModpackParams {
  manifest: ManifestVersion
  instancePath: string
  onProgress?: (event: InstallProgressEvent) => void
}

export type InstallProgressEvent =
  | { type: 'backup' }
  | { type: 'downloading'; filename: string; modIndex: number; totalMods: number }
  | { type: 'removing'; filename: string }
  | { type: 'done' }

export interface ManualDownload {
  filename: string
  pageUrl: string
}

export interface InstallModpackResult {
  installed: string[]
  removed: string[]
  skipped: string[]
  /** Mods que el jugador debe descargar a mano y copiar en mods/ (el autor bloquea las descargas por API) */
  manual: ManualDownload[]
}

/**
 * Puerto de descarga y verificación de integridad.
 */
export interface DownloaderPort {
  download(url: string, destPath: string, onProgress?: (pct: number) => void): Promise<void>
  fileMatchesSha256(filePath: string, sha256: string): Promise<boolean>
}

/** El manifest trae un nombre de archivo que podría escribir fuera de la carpeta mods/ */
export class UnsafeModFilenameError extends Error {
  constructor(readonly filename: string) {
    super(`Nombre de archivo de mod no permitido en el manifest: "${filename}"`)
    this.name = 'UnsafeModFilenameError'
  }
}

/** Lo descargado no coincide con el hash publicado en el manifest */
export class ModIntegrityError extends Error {
  constructor(readonly filename: string) {
    super(`El archivo descargado de ${filename} no coincide con el hash del manifest. Se descartó.`)
    this.name = 'ModIntegrityError'
  }
}

/** Solo un nombre .jar simple: sin carpetas, sin "..", sin rutas absolutas ni caracteres de control. */
export function isSafeModFilename(filename: string): boolean {
  return (
    filename.length > 4 &&
    filename.length <= 255 &&
    filename.toLowerCase().endsWith('.jar') &&
    !filename.startsWith('.') &&
    basename(filename) === filename &&
    !/[\\/:*?"<>|]/.test(filename) &&
    ![...filename].some(char => char.charCodeAt(0) < 0x20)
  )
}

export class InstallModpackUseCase {
  constructor(
    private readonly fs: FileSystemAdapter,
    private readonly resolver: ModUrlResolverPort,
    private readonly downloader: DownloaderPort,
  ) {}

  async execute(params: InstallModpackParams): Promise<InstallModpackResult> {
    const { manifest, instancePath, onProgress } = params
    const modsDir = join(instancePath, 'mods')

    // 0. Validar el manifest antes de tocar el disco
    const unsafe = manifest.mods.find(m => !isSafeModFilename(m.filename))
    if (unsafe) throw new UnsafeModFilenameError(unsafe.filename)

    // 1. Backup previo a cualquier cambio
    onProgress?.({ type: 'backup' })
    await this.createBackup(instancePath, manifest.packVersion)

    await this.fs.ensureDir(modsDir)

    // 2. Solo instalar mods client y both
    const clientMods = manifest.mods.filter(
      m => m.side === 'client' || m.side === 'both',
    )

    const existingFiles = new Set(await this.fs.listFiles(modsDir))
    const manifestFilenames = new Set(clientMods.map(m => m.filename))

    // Mods a eliminar: están en disco pero no en el manifest
    const toRemove = [...existingFiles].filter(
      f => f.endsWith('.jar') && !manifestFilenames.has(f),
    )

    // Mods a instalar/saltar según SHA256
    const toInstall: ManifestMod[] = []
    const toSkip: string[] = []

    for (const mod of clientMods) {
      const modPath = join(modsDir, mod.filename)
      const alreadyValid = await this.downloader.fileMatchesSha256(modPath, mod.sha256)
      if (alreadyValid) {
        toSkip.push(mod.filename)
      } else {
        toInstall.push(mod)
      }
    }

    // 3. Eliminar mods obsoletos
    for (const filename of toRemove) {
      onProgress?.({ type: 'removing', filename })
      await this.fs.remove(join(modsDir, filename))
    }

    // 4. Descargar mods nuevos o modificados
    const installed: string[] = []
    const manual: ManualDownload[] = []
    for (let i = 0; i < toInstall.length; i++) {
      const mod = toInstall[i]!
      onProgress?.({
        type: 'downloading',
        filename: mod.filename,
        modIndex: i + 1,
        totalMods: toInstall.length,
      })

      const manualDownload = await this.downloadMod(mod, modsDir)
      if (manualDownload) manual.push(manualDownload)
      else installed.push(mod.filename)
    }

    onProgress?.({ type: 'done' })

    return { installed, removed: toRemove, skipped: toSkip, manual }
  }

  /**
   * Devuelve la descarga manual pendiente si el mod no se puede bajar automáticamente.
   * Se descarga a un archivo .part, se comprueba el hash y solo entonces se mueve a mods/:
   * un archivo cortado o alterado nunca queda en la carpeta del juego.
   */
  private async downloadMod(mod: ManifestMod, modsDir: string): Promise<ManualDownload | null> {
    const finalPath = join(modsDir, mod.filename)
    const partPath = `${finalPath}.part`
    try {
      const url = await this.resolver.getDownloadUrl(mod)
      await this.downloader.download(url, partPath)
    } catch (error) {
      await this.fs.remove(partPath)
      if (error instanceof ManualDownloadRequiredError) return { filename: mod.filename, pageUrl: error.pageUrl }
      throw error
    }

    if (!(await this.downloader.fileMatchesSha256(partPath, mod.sha256))) {
      await this.fs.remove(partPath)
      throw new ModIntegrityError(mod.filename)
    }
    await this.fs.move(partPath, finalPath)
    return null
  }

  private async createBackup(instancePath: string, newVersion: string): Promise<void> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backupDir = join(instancePath, 'backups', `${timestamp}_pre-${newVersion}`)
    const modsDir = join(instancePath, 'mods')

    if (this.fs.exists(modsDir)) {
      await this.fs.copyDir(modsDir, join(backupDir, 'mods'))
    }
  }
}
