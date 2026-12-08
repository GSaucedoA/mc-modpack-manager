import { join } from 'path'
import { mkdir, readFile, writeFile } from 'fs/promises'
import type { ManifestVersion, PackTarget } from '@mc-modpack-manager/shared'

/** Lo que la instancia tiene instalado ahora mismo, guardado dentro de la propia instancia. */
export interface InstalledPack {
  packName: string
  packVersion: string
  target: PackTarget
  serverAddress: string
  installedAt: string
}

const STATE_DIR = '.mcmm'
const STATE_FILE = 'installed.json'

export class InstalledPackStore {
  async read(instancePath: string): Promise<InstalledPack | null> {
    try {
      const raw = await readFile(join(instancePath, STATE_DIR, STATE_FILE), 'utf-8')
      return JSON.parse(raw) as InstalledPack
    } catch {
      return null
    }
  }

  async writeFromManifest(instancePath: string, manifest: ManifestVersion): Promise<InstalledPack> {
    const installed: InstalledPack = {
      packName: manifest.packName,
      packVersion: manifest.packVersion,
      target: { gameVersion: manifest.gameVersion, loader: { id: manifest.loader.id, version: manifest.loader.version } },
      serverAddress: manifest.serverIp,
      installedAt: new Date().toISOString(),
    }
    await mkdir(join(instancePath, STATE_DIR), { recursive: true })
    await writeFile(join(instancePath, STATE_DIR, STATE_FILE), JSON.stringify(installed, null, 2), 'utf-8')
    return installed
  }
}
