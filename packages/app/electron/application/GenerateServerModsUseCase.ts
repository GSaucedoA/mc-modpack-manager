import { join } from 'path'
import { tmpdir } from 'os'
import { mkdir, rm } from 'fs/promises'
import AdmZip from 'adm-zip'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import type { ModUrlResolverPort } from './ModUrlResolver'

export class GenerateServerModsUseCase {
  constructor(
    private readonly fs: FileSystemAdapter,
    private readonly resolver: ModUrlResolverPort,
  ) {}

  async execute(manifest: ManifestVersion): Promise<string> {
    const tempDir = join(tmpdir(), `mc-modpack-server-${Date.now()}`)
    const modsDir = join(tempDir, 'mods')
    const zipPath = join(tmpdir(), `server-mods-${manifest.packVersion}.zip`)

    try {
      await mkdir(modsDir, { recursive: true })

      // 1. Filtrar mods para el servidor
      const serverMods = manifest.mods.filter(m => m.side === 'server' || m.side === 'both')

      // 2. Descargar cada mod
      for (const mod of serverMods) {
        const downloadUrl = await this.resolver.getDownloadUrl(mod)
        const dest = join(modsDir, mod.filename)
        await this.fs.downloadFile(downloadUrl, dest)
      }

      // 3. Crear el ZIP
      const zip = new AdmZip()
      zip.addLocalFolder(modsDir, 'mods')
      zip.writeZip(zipPath)

      return zipPath
    } catch (error) {
      throw new Error(`Error al generar server mods: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      // Limpiar carpeta temporal de mods, pero no el ZIP resultante
      await rm(tempDir, { recursive: true, force: true })
    }
  }
}
