import { join } from 'path'
import type { ManifestVersion, ManifestMod } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'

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

export interface InstallModpackResult {
  installed: string[]
  removed: string[]
  skipped: string[]
}

/**
 * Puerto para resolver la URL de descarga de un mod.
 * Para mods 'local' usa directamente downloadUrl del manifest.
 * Para modrinth/curseforge resuelve desde la API de cada fuente.
 */
export interface ModUrlResolverPort {
  getDownloadUrl(mod: ManifestMod): Promise<string>
}

/**
 * Puerto de descarga y verificación de integridad.
 */
export interface DownloaderPort {
  download(url: string, destPath: string, onProgress?: (pct: number) => void): Promise<void>
  fileMatchesSha256(filePath: string, sha256: string): Promise<boolean>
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
    for (let i = 0; i < toInstall.length; i++) {
      const mod = toInstall[i]!
      onProgress?.({
        type: 'downloading',
        filename: mod.filename,
        modIndex: i + 1,
        totalMods: toInstall.length,
      })

      const url = await this.resolver.getDownloadUrl(mod)
      const destPath = join(modsDir, mod.filename)
      await this.downloader.download(url, destPath)
    }

    onProgress?.({ type: 'done' })

    return {
      installed: toInstall.map(m => m.filename),
      removed: toRemove,
      skipped: toSkip,
    }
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
