// Implementado en feat/mod-sources
import type { ModSource } from '@mc-modpack-manager/shared'
export class ModrinthModSource implements ModSource {
  readonly id = 'modrinth'
  readonly displayName = 'Modrinth'
  async search(): Promise<never[]> { return [] }
  async resolve(): Promise<never> { throw new Error('Not implemented') }
  async download(): Promise<void> { throw new Error('Not implemented') }
}
