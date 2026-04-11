import axios from 'axios'
import { join } from 'path'
import { existsSync } from 'fs'
import { installNeoForged } from '@xmcl/installer'
import type { ModLoader, ModLoaderVersion } from '@mc-modpack-manager/shared'

export class NeoForgeModLoader implements ModLoader {
  readonly id = 'neoforge'
  readonly displayName = 'NeoForge'

  private readonly MAVEN_URL = 'https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml'

  async listVersions(gameVersion: string): Promise<ModLoaderVersion[]> {
    try {
      const response = await axios.get(this.MAVEN_URL)
      const xml = response.data as string

      // Extraer todas las versiones usando regex simple
      const versionMatches = xml.matchAll(/<version>(.*?)<\/version>/g)
      const allVersions = Array.from(versionMatches).map(m => m[1] ?? '')

      // NeoForge 20.x es para 1.20.x, 21.x es para 1.21.x, etc.
      // El primer segmento de la versión de NeoForge coincide con el segmento menor de Minecraft (ej: 1.21.1 -> 21)
      const majorVersion = gameVersion.split('.')[1]
      if (!majorVersion) return []

      const prefix = `${majorVersion}.`

      return allVersions
        .filter(v => v.startsWith(prefix))
        .map(v => ({
          id: `neoforge-${v}`,
          loaderVersion: v,
          gameVersion,
          stable: true, // NeoForge no marca estabilidad en maven-metadata
        }))
        .reverse() // Versiones más recientes primero
    } catch (error) {
      console.error('Error listing NeoForge versions:', error)
      return []
    }
  }

  async install(
    version: ModLoaderVersion,
    instancePath: string,
    onProgress?: (pct: number) => void
  ): Promise<void> {
    try {
      await installNeoForged(
        'neoforge',
        version.loaderVersion,
        instancePath,
        {} // Options vacías por ahora
      )
      // XMCL installer no provee progreso fácilmente en neoforge de forma directa sin mas configuración
      if (onProgress) onProgress(100)
    } catch (error) {
      throw new Error(`Error installing NeoForge ${version.loaderVersion}: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async isInstalled(version: ModLoaderVersion, instancePath: string): Promise<boolean> {
    // 1. Verificar el JSON de la versión que espera el launcher
    const versionId = `${version.gameVersion}-neoforge-${version.loaderVersion}`
    const jsonPath = join(instancePath, 'versions', versionId, `${versionId}.json`)
    
    // 2. Verificar si el archivo JAR del loader existe en el directorio de librerías
    const jarPath = join(
      instancePath,
      'libraries',
      'net',
      'neoforged',
      'neoforge',
      version.loaderVersion,
      `neoforge-${version.loaderVersion}-universal.jar`
    )
    
    return existsSync(jsonPath) && existsSync(jarPath)
  }
}
