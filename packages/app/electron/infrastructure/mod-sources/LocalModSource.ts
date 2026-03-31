import { createHash } from 'crypto'
import { readFile, stat, copyFile } from 'fs/promises'
import { join, basename } from 'path'
import type { ModSource, ModSearchResult, ModVersion } from '@mc-modpack-manager/shared'

/**
 * Fuente de mods local: trabaja con archivos .jar en el sistema de archivos.
 * - search() siempre retorna vacío; los mods locales se agregan por ruta explícita.
 * - resolve(filePath, _): lee el archivo y computa su SHA256.
 * - download(): copia el archivo al destino.
 */
export class LocalModSource implements ModSource {
  readonly id = 'local'
  readonly displayName = 'Local'

  async search(_query: string, _gameVersion: string, _loader: string): Promise<ModSearchResult[]> {
    return []
  }

  /**
   * @param sourceId Ruta absoluta al archivo .jar
   * @param _versionId Ignorado; el SHA256 se computa desde el archivo
   */
  async resolve(sourceId: string, _versionId: string): Promise<ModVersion> {
    const fileStat = await stat(sourceId)
    const sha256 = await computeSha256(sourceId)
    const filename = basename(sourceId)

    return {
      versionId: sha256,
      name: filename,
      gameVersions: [],
      loaders: [],
      downloadUrl: pathToFileUrl(sourceId),
      sha256,
      fileSize: fileStat.size,
      dependencies: [],
    }
  }

  /**
   * Copia el archivo desde su ruta original al directorio destino.
   * @param version ModVersion con downloadUrl = file:// URL al .jar
   * @param destDir Directorio de destino (se usa el nombre original del archivo)
   */
  async download(
    version: ModVersion,
    destDir: string,
    onProgress?: (pct: number) => void,
  ): Promise<void> {
    if (!version.downloadUrl) {
      throw new LocalModSourceError('El mod local no tiene downloadUrl')
    }

    const sourcePath = fileUrlToPath(version.downloadUrl)
    const filename = basename(sourcePath)
    const destPath = join(destDir, filename)

    await copyFile(sourcePath, destPath)
    onProgress?.(100)
  }
}

export class LocalModSourceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LocalModSourceError'
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export async function computeSha256(filePath: string): Promise<string> {
  const buffer = await readFile(filePath)
  return createHash('sha256').update(buffer).digest('hex')
}

function pathToFileUrl(filePath: string): string {
  // Normaliza separadores en Windows
  const normalized = filePath.replace(/\\/g, '/')
  return normalized.startsWith('/') ? `file://${normalized}` : `file:///${normalized}`
}

function fileUrlToPath(fileUrl: string): string {
  return decodeURIComponent(fileUrl.replace(/^file:\/\/\/?/, ''))
}
