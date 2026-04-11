import { join } from 'path'
import { existsSync } from 'fs'
import { readFile, writeFile } from 'fs/promises'
import { spawn } from 'child_process'
import type { LauncherIntegration, LauncherProfile } from '@mc-modpack-manager/shared'

// ─── Rutas conocidas por OS ───────────────────────────────────────────────────

function getSKLauncherDirs(): string[] {
  switch (process.platform) {
    case 'win32': {
      const appData = process.env['APPDATA'] ?? ''
      const localAppData = process.env['LOCALAPPDATA'] ?? ''
      return [
        join(appData, 'SKlauncher'),
        join(localAppData, 'SKlauncher'),
      ]
    }
    case 'darwin':
      return [join(process.env['HOME'] ?? '', 'Library', 'Application Support', 'SKlauncher')]
    default:
      return [
        join(process.env['HOME'] ?? '', '.sklauncher'),
        join(process.env['HOME'] ?? '', '.local', 'share', 'SKlauncher'),
      ]
  }
}

function getSKLauncherExecutables(): string[] {
  switch (process.platform) {
    case 'win32': {
      const localAppData = process.env['LOCALAPPDATA'] ?? ''
      const appData = process.env['APPDATA'] ?? ''
      return [
        join(localAppData, 'SKlauncher', 'SKlauncher.exe'),
        join(appData, 'SKlauncher', 'SKlauncher.exe'),
      ]
    }
    case 'darwin':
      return ['/Applications/SKlauncher.app/Contents/MacOS/SKlauncher']
    default:
      return [
        join(process.env['HOME'] ?? '', '.sklauncher', 'SKlauncher'),
        '/usr/bin/sklauncher',
      ]
  }
}

// ─── Tipos del accounts.json de SKLauncher ───────────────────────────────────

interface SKProfilesJson {
  profiles: Record<string, SKProfile>
}

interface SKProfile {
  name: string
  gameDirectory?: string
  lastVersionId?: string
  created?: string
  lastUsed?: string
}

// ─── Implementación ───────────────────────────────────────────────────────────

export class SKLauncherIntegration implements LauncherIntegration {
  readonly id = 'sklauncher'
  readonly displayName = 'SKLauncher'

  async detect(customPath?: string): Promise<string | null> {
    if (customPath && existsSync(customPath)) return customPath
    for (const dir of getSKLauncherDirs()) {
      if (existsSync(dir)) return dir
    }
    return null
  }

  async listProfiles(customPath?: string): Promise<LauncherProfile[]> {
    const skDir = await this.detect(customPath)
    if (!skDir) return []

    // SKLauncher reutiliza el formato launcher_profiles.json de Mojang
    const profilesPath = join(skDir, 'launcher_profiles.json')
    if (!existsSync(profilesPath)) return []

    try {
      const raw = await readFile(profilesPath, 'utf-8')
      const data = JSON.parse(raw) as SKProfilesJson

      return Object.entries(data.profiles)
        .filter(([, p]) => Boolean(p.gameDirectory))
        .map(([id, p]) => ({
          id,
          name: p.name,
          instancePath: p.gameDirectory ?? skDir,
          gameVersion: extractGameVersion(p.lastVersionId ?? ''),
          loaderVersion: extractLoaderVersion(p.lastVersionId ?? ''),
        }))
    } catch {
      return []
    }
  }

  async createOrUpdateProfile(profile: LauncherProfile, customPath?: string): Promise<void> {
    const skDir = await this.detect(customPath)
    if (!skDir) throw new Error('SKLauncher no encontrado')

    const profilesPath = join(skDir, 'launcher_profiles.json')

    let data: SKProfilesJson = { profiles: {} }
    if (existsSync(profilesPath)) {
      try {
        const raw = await readFile(profilesPath, 'utf-8')
        data = JSON.parse(raw) as SKProfilesJson
      } catch {
        // JSON corrupto → empezar de cero
      }
    }

    const now = new Date().toISOString()
    const versionId = buildVersionId(profile.gameVersion, profile.loaderVersion)

    data.profiles[profile.id] = {
      name: profile.name,
      gameDirectory: profile.instancePath,
      lastVersionId: versionId,
      created: data.profiles[profile.id]?.created ?? now,
      lastUsed: now,
    }

    await writeFile(profilesPath, JSON.stringify(data, null, 2), 'utf-8')
  }

  async launch(profileId: string, _customPath?: string): Promise<void> {
    const execPath = getSKLauncherExecutables().find(p => existsSync(p))

    if (!execPath) {
      throw new Error(
        'No se encontró el ejecutable de SKLauncher. Ábrelo manualmente y selecciona el perfil.',
      )
    }

    // SKLauncher acepta --profile para seleccionar el perfil directamente
    spawn(execPath, ['--profile', profileId], { detached: true, stdio: 'ignore' }).unref()
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function extractGameVersion(lastVersionId: string): string {
  return lastVersionId.split('-')[0] ?? lastVersionId
}

function extractLoaderVersion(lastVersionId: string): string {
  const parts = lastVersionId.split('-')
  return parts.length >= 3 ? (parts[2] ?? '') : ''
}

function buildVersionId(gameVersion: string, loaderVersion: string): string {
  if (!loaderVersion) return gameVersion
  return `${gameVersion}-neoforge-${loaderVersion}`
}
