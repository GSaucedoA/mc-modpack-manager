// Implementado en feat/launcher-integration
import type { LauncherIntegration } from '@mc-modpack-manager/shared'
export class OfficialLauncherIntegration implements LauncherIntegration {
  readonly id = 'official'
  readonly displayName = 'Launcher Oficial de Minecraft'
  async detect(): Promise<null> { return null }
  async listProfiles() { return [] }
  async createOrUpdateProfile(): Promise<void> { throw new Error('Not implemented') }
  async launch(): Promise<void> { throw new Error('Not implemented') }
}
