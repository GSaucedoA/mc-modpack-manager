// Implementado en feat/mod-sources
import type { ModSource } from '@mc-modpack-manager/shared'
export class LocalModSource implements ModSource {
  readonly id = 'local'
  readonly displayName = 'Local'
  async search(): Promise<never[]> { return [] }
  async resolve(): Promise<never> { throw new Error('Not implemented') }
  async download(): Promise<void> { throw new Error('Not implemented') }
}
