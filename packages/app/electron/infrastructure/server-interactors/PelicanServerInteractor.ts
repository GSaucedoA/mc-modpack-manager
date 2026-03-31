// Implementado en feat/admin-tools
import type { ServerInteractor } from '@mc-modpack-manager/shared'
export class PelicanServerInteractor implements ServerInteractor {
  readonly id = 'pelican'
  readonly displayName = 'Pelican'
  async getStatus() { return { online: false } }
  async uploadServerMods(): Promise<void> { throw new Error('Not implemented') }
  async updateModLoader(): Promise<void> { throw new Error('Not implemented') }
  async restart(): Promise<void> { throw new Error('Not implemented') }
}
