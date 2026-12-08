import axios from 'axios'
import { join } from 'path'
import { existsSync } from 'fs'
import { installNeoForged } from '@xmcl/installer'
import { downloadDispatcher } from '../net/download-dispatcher'
import type { ModLoader, ModLoaderInstallOptions, ModLoaderVersion } from '@mc-modpack-manager/shared'

const FIRST_YEAR_BASED_MAJOR = 25

/**
 * Versión de Minecraft para la que se publicó una versión de NeoForge, o null si no sigue el esquema.
 * - Esquema 1.x: "21.1.77" → "1.21.1", "21.0.3-beta" → "1.21"
 * - Esquema por año (Minecraft 26.1+): "26.1.0.5" → "26.1", "26.1.1.2" → "26.1.1"
 */
export function neoForgeToGameVersion(neoForgeVersion: string): string | null {
  const [major, minor, patch] = (neoForgeVersion.split('-')[0] ?? '').split('.')
  if (!major || !minor || !/^\d+$/.test(major) || !/^\d+$/.test(minor)) return null

  // Versiones de broma u otras rarezas del maven ("0.25w14craftmine.3-beta")
  if (Number(major) < 20) return null

  if (Number(major) <= FIRST_YEAR_BASED_MAJOR) {
    return minor === '0' ? `1.${major}` : `1.${major}.${minor}`
  }
  return patch && patch !== '0' ? `${major}.${minor}.${patch}` : `${major}.${minor}`
}

export class NeoForgeModLoader implements ModLoader {
  readonly id = 'neoforge'
  readonly displayName = 'NeoForge'

  private readonly MAVEN_URL = 'https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml'

  async listVersions(gameVersion: string): Promise<ModLoaderVersion[]> {
    try {
      return (await this.fetchAllVersions())
        .filter(v => neoForgeToGameVersion(v) === gameVersion)
        .map(v => ({
          id: `neoforge-${v}`,
          loaderVersion: v,
          gameVersion,
          // NeoForge marca las versiones de prueba con sufijo (-beta, -alpha)
          stable: !v.includes('-'),
        }))
        .reverse() // Versiones más recientes primero
    } catch (error) {
      console.error('Error listing NeoForge versions:', error)
      return []
    }
  }

  async listSupportedGameVersions(): Promise<string[]> {
    try {
      const gameVersions = (await this.fetchAllVersions())
        .map(neoForgeToGameVersion)
        .filter((v): v is string => v !== null)
      return [...new Set(gameVersions)].reverse()
    } catch (error) {
      console.error('Error listing NeoForge game versions:', error)
      return []
    }
  }

  private async fetchAllVersions(): Promise<string[]> {
    const response = await axios.get(this.MAVEN_URL)
    const xml = response.data as string
    return Array.from(xml.matchAll(/<version>(.*?)<\/version>/g)).map(m => m[1] ?? '')
  }

  async install(
    version: ModLoaderVersion,
    minecraftRoot: string,
    onProgress?: (pct: number) => void,
    options?: ModLoaderInstallOptions,
  ): Promise<void> {
    try {
      await installNeoForged(
        'neoforge',
        version.loaderVersion,
        minecraftRoot,
        { dispatcher: downloadDispatcher, ...(options?.javaPath ? { java: options.javaPath } : {}) },
      )
      // El instalador de XMCL no expone progreso parcial para NeoForge
      onProgress?.(100)
    } catch (error) {
      throw new Error(`Error installing NeoForge ${version.loaderVersion}: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async isInstalled(version: ModLoaderVersion, minecraftRoot: string): Promise<boolean> {
    const versionId = this.getVersionId(version)
    return existsSync(join(minecraftRoot, 'versions', versionId, `${versionId}.json`))
  }

  getVersionId(version: ModLoaderVersion): string {
    // Es el "id" del version.json que trae el instalador de NeoForge
    return `neoforge-${version.loaderVersion}`
  }
}
