import { join } from 'path'
import { existsSync } from 'fs'
import { readFile, writeFile } from 'fs/promises'
import { spawn } from 'child_process'
import type { LauncherIntegration, LauncherProfile } from '@mc-modpack-manager/shared'

// ─── Rutas conocidas por OS ───────────────────────────────────────────────────

function getDefaultMinecraftDirs(): string[] {
  switch (process.platform) {
    case 'win32': {
      const appData = process.env['APPDATA'] ?? ''
      return [join(appData, '.minecraft')]
    }
    case 'darwin':
      return [join(process.env['HOME'] ?? '', 'Library', 'Application Support', 'minecraft')]
    default:
      return [join(process.env['HOME'] ?? '', '.minecraft')]
  }
}

function getLauncherExecutables(): string[] {
  switch (process.platform) {
    case 'win32': {
      const programFiles = process.env['PROGRAMFILES'] ?? 'C:\\Program Files'
      const programFilesX86 = process.env['PROGRAMFILES(X86)'] ?? 'C:\\Program Files (x86)'
      return [
        join(programFiles, 'Minecraft Launcher', 'MinecraftLauncher.exe'),
        join(programFilesX86, 'Minecraft Launcher', 'MinecraftLauncher.exe'),
        // Microsoft Store versión
        join(process.env['LOCALAPPDATA'] ?? '', 'Packages',
          'Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'LocalCache', 'Local', 'runtime'),
      ]
    }
    case 'darwin':
      return ['/Applications/Minecraft.app/Contents/MacOS/launcher']
    default:
      return [
        '/usr/bin/minecraft-launcher',
        join(process.env['HOME'] ?? '', '.local', 'share', 'minecraft-launcher', 'minecraft-launcher'),
      ]
  }
}

// ─── Tipos del launcher-profiles.json ────────────────────────────────────────

interface LauncherProfilesJson {
  profiles: Record<string, OfficialProfile>
  settings?: Record<string, unknown>
}

interface OfficialProfile {
  name: string
  type: string
  gameDir?: string
  lastVersionId: string
  created: string
  lastUsed: string
  icon?: string
}

// ─── Implementación ───────────────────────────────────────────────────────────

export class OfficialLauncherIntegration implements LauncherIntegration {
  readonly id = 'official'
  readonly displayName = 'Launcher Oficial de Minecraft'

  /** Retorna la ruta del directorio .minecraft si el launcher está instalado. */
  async detect(customPath?: string): Promise<string | null> {
    if (customPath && existsSync(customPath)) return customPath
    for (const dir of getDefaultMinecraftDirs()) {
      if (existsSync(dir)) return dir
    }
    return null
  }

  async listProfiles(customPath?: string): Promise<LauncherProfile[]> {
    const mcDir = await this.detect(customPath)
    if (!mcDir) return []

    const profilesPath = join(mcDir, 'launcher_profiles.json')
    if (!existsSync(profilesPath)) return []

    try {
      const raw = await readFile(profilesPath, 'utf-8')
      const data = JSON.parse(raw) as LauncherProfilesJson

      return Object.entries(data.profiles)
        .filter(([, p]) => p.type === 'custom')
        .map(([id, p]) => ({
          id,
          name: p.name,
          instancePath: p.gameDir ?? mcDir,
          gameVersion: extractGameVersion(p.lastVersionId),
          loaderVersion: extractLoaderVersion(p.lastVersionId),
        }))
    } catch {
      return []
    }
  }

  async createOrUpdateProfile(profile: LauncherProfile, customPath?: string): Promise<void> {
    const mcDir = await this.detect(customPath)
    if (!mcDir) throw new Error('Launcher oficial no encontrado')

    const profilesPath = join(mcDir, 'launcher_profiles.json')

    let data: LauncherProfilesJson = { profiles: {} }
    if (existsSync(profilesPath)) {
      try {
        const raw = await readFile(profilesPath, 'utf-8')
        data = JSON.parse(raw) as LauncherProfilesJson
      } catch {
        // Si el JSON está corrupto, empezamos de cero
      }
    }

    const now = new Date().toISOString()
    const versionId = buildVersionId(profile.gameVersion, profile.loaderVersion)

    data.profiles[profile.id] = {
      name: profile.name,
      type: 'custom',
      gameDir: profile.instancePath,
      lastVersionId: versionId,
      created: data.profiles[profile.id]?.created ?? now,
      lastUsed: now,
    }

    await writeFile(profilesPath, JSON.stringify(data, null, 2), 'utf-8')
  }

  async launch(profileId: string, _customPath?: string): Promise<void> {
    const execPath = getLauncherExecutables().find(p => existsSync(p))

    if (execPath) {
      // Lanzar con --workDir o profileId según la versión
      spawn(execPath, ['--workDir', profileId], { detached: true, stdio: 'ignore' }).unref()
      return
    }

    // Fallback: abrir con el protocolo de Minecraft si el ejecutable no se encontró
    const url = `minecraft://launch?profileId=${encodeURIComponent(profileId)}`
    await openUrl(url)
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Extrae la versión del juego del campo lastVersionId.
 * Ejemplos: "1.21.1-forge-47.2.0" → "1.21.1", "1.21.1" → "1.21.1"
 */
function extractGameVersion(lastVersionId: string): string {
  return lastVersionId.split('-')[0] ?? lastVersionId
}

/**
 * Extrae la versión del loader del campo lastVersionId.
 * Ejemplo: "1.21.1-forge-47.2.0" → "47.2.0", "1.21.1" → ""
 */
function extractLoaderVersion(lastVersionId: string): string {
  const parts = lastVersionId.split('-')
  return parts.length >= 3 ? (parts[2] ?? '') : ''
}

/**
 * Construye el lastVersionId compatible con el launcher oficial.
 * Ejemplo: gameVersion="1.21.1", loaderVersion="21.1.0" → "1.21.1-neoforge-21.1.0"
 */
function buildVersionId(gameVersion: string, loaderVersion: string): string {
  if (!loaderVersion) return gameVersion
  return `${gameVersion}-neoforge-${loaderVersion}`
}

async function openUrl(url: string): Promise<void> {
  const { shell } = await import('electron')
  await shell.openExternal(url)
}
