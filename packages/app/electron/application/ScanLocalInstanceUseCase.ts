import { join } from 'path'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import AdmZip from 'adm-zip'
import type { ManifestVersion, ManifestMod } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'

/** Estructura parcial del archivo minecraftinstance.json de CurseForge */
interface CurseForgeInstanceJson {
  name: string
  gameVersion: string
  baseModLoader: {
    name: string
    type: number
  }
  installedAddons: Array<{
    addonID: number
    installedFile: {
      id: number
      fileName: string
      sha1: string
    }
  }>
}

export class ScanLocalInstanceUseCase {
  constructor(private readonly fs: FileSystemAdapter) {}

  async execute(instancePath: string): Promise<ManifestVersion> {
    const cfJsonPath = join(instancePath, 'minecraftinstance.json')

    if (this.fs.exists(cfJsonPath)) {
      return this.scanCurseForgeInstance(cfJsonPath, instancePath)
    }

    // Fallback: Escaneo genérico de la carpeta mods
    return this.scanGenericInstance(instancePath)
  }

  private async scanCurseForgeInstance(jsonPath: string, instancePath: string): Promise<ManifestVersion> {
    const raw = await readFile(jsonPath, 'utf-8')
    const data = JSON.parse(raw) as CurseForgeInstanceJson

    const loaderName = data.baseModLoader.name.toLowerCase()
    let loaderId = 'neoforge' // Default
    let loaderVersion = ''

    if (loaderName.includes('forge')) {
      loaderId = loaderName.includes('neoforge') ? 'neoforge' : 'forge'
      loaderVersion = loaderName.split('-').pop() || ''
    } else if (loaderName.includes('fabric')) {
      loaderId = 'fabric'
      loaderVersion = loaderName.split('-').pop() || ''
    }

    const mods: ManifestMod[] = []
    
    for (const addon of data.installedAddons) {
      const fileName = addon.installedFile.fileName
      const modPath = join(instancePath, 'mods', fileName)
      
      let side: 'client' | 'server' | 'both' = 'both'
      let versionDisplay = ''

      if (existsSync(modPath)) {
        const meta = await this.extractModMetadata(modPath)
        side = meta.side
        versionDisplay = meta.version
      }

      mods.push({
        filename: fileName,
        sourceId: String(addon.addonID),
        versionId: String(addon.installedFile.id),
        versionDisplay,
        source: 'curseforge',
        side,
        sha256: addon.installedFile.sha1,
      })
    }

    return {
      packVersion: '0.1.0',
      gameVersion: data.gameVersion,
      loader: {
        id: loaderId,
        version: loaderVersion,
      },
      minimumAppVersion: '0.1.0',
      mods,
      migrations: [],
    }
  }

  private async scanGenericInstance(instancePath: string): Promise<ManifestVersion> {
    const modsDir = join(instancePath, 'mods')
    const mods: ManifestMod[] = []

    if (this.fs.exists(modsDir)) {
      const files = await this.fs.listFiles(modsDir)
      for (const file of files) {
        if (file.endsWith('.jar')) {
          const fullPath = join(modsDir, file)
          try {
            const sha256 = await this.fs.sha256(fullPath)
            const meta = await this.extractModMetadata(fullPath)
            
            mods.push({
              filename: file,
              sourceId: file,
              versionId: 'local',
              versionDisplay: meta.version,
              source: 'local',
              side: meta.side,
              sha256,
              localPath: fullPath,
            })
          } catch (e) {
            console.error(`Error hasheando mod local ${file}:`, e)
          }
        }
      }
    }

    return {
      packVersion: '0.1.0',
      gameVersion: '1.20.1',
      loader: {
        id: 'neoforge',
        version: '',
      },
      minimumAppVersion: '0.1.0',
      mods,
      migrations: [],
    }
  }

  /**
   * Intenta extraer metadatos del archivo .jar leyendo archivos de config internos
   */
  private async extractModMetadata(jarPath: string): Promise<{ version: string; side: 'client' | 'server' | 'both' }> {
    try {
      const zip = new AdmZip(jarPath)
      
      // 1. Detección Fabric (fabric.mod.json)
      const fabricJsonEntry = zip.getEntry('fabric.mod.json')
      if (fabricJsonEntry) {
        const data = JSON.parse(fabricJsonEntry.getData().toString('utf-8'))
        return {
          version: data.version || '',
          side: data.environment === 'client' ? 'client' : 'both'
        }
      }

      // 2. Detección Forge/NeoForge (mods.toml o neoforge.mods.toml)
      const tomlEntry = zip.getEntry('META-INF/neoforge.mods.toml') || zip.getEntry('META-INF/mods.toml')
      if (tomlEntry) {
        const content = tomlEntry.getData().toString('utf-8')
        // El formato TOML es complejo para regex simple, pero buscamos patrones comunes
        const versionMatch = content.match(/version\s*=\s*["']([^"']+)["']/)
        const isClientOnly = content.includes('displayTest="IGNORE_ALL_VERSION"') || content.includes('side="CLIENT"')
        
        return {
          version: versionMatch ? versionMatch[1] : '',
          side: isClientOnly ? 'client' : 'both'
        }
      }

      return { version: '', side: 'both' }
    } catch {
      return { version: '', side: 'both' }
    }
  }
}
