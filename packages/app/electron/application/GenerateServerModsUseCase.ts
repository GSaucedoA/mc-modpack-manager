import { join } from 'path'
import { tmpdir } from 'os'
import { mkdir, rm } from 'fs/promises'
import AdmZip from 'adm-zip'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'

export class GenerateServerModsUseCase {
  constructor(private readonly fs: FileSystemAdapter) {}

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
        // Para descargar necesitamos una URL.
        // Si es modrinth/curseforge, el manifest original no tiene la URL de descarga (solo sha256).
        // Sin embargo, para la Fase 8 simplificaremos: 
        // El administrador debería tener los archivos localmente o el caso de uso debería resolver las URLs.
        
        // Asumimos que si estamos en el proceso de publicación, el admin ya tiene los archivos 
        // o las URLs están disponibles. 
        // Por ahora, usaremos el downloadUrl si existe (fuente 'local') 
        // o lanzaremos error si no sabemos de dónde bajarlo sin un resolve previo.
        
        if (mod.source === 'local' && mod.downloadUrl) {
           const dest = join(modsDir, mod.filename)
           await this.fs.downloadFile(mod.downloadUrl, dest)
        } else {
          // TODO: En una implementación completa, aquí llamaríamos a los ModSources 
          // para obtener las URLs de descarga de Modrinth/CurseForge basadas en versionId
          console.warn(`Mod ${mod.filename} no es local, saltando en esta versión simplificada`)
        }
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
