// Implementado en feat/launcher-integration
import type { LauncherIntegration } from '@mc-modpack-manager/shared'
export class SKLauncherIntegration implements LauncherIntegration {
  readonly id = 'sklauncher'
  readonly displayName = 'SKLauncher'
  async detect(): Promise<null> { return null }
  async listProfiles() { return [] }
  async createOrUpdateProfile(): Promise<void> { throw new Error('Not implemented') }
  async launch(): Promise<void> { throw new Error('Not implemented') }
}
