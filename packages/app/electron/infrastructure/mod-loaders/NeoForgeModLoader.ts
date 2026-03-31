// Implementado en feat/mod-loader
import type { ModLoader } from '@mc-modpack-manager/shared'
export class NeoForgeModLoader implements ModLoader {
  readonly id = 'neoforge'
  readonly displayName = 'NeoForge'
  async listVersions(): Promise<never[]> { return [] }
  async install(): Promise<void> { throw new Error('Not implemented') }
  async isInstalled(): Promise<boolean> { return false }
}
