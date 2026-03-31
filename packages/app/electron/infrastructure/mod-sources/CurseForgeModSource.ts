// Implementado en feat/mod-sources
import type { ModSource } from '@mc-modpack-manager/shared'
export class CurseForgeModSource implements ModSource {
  readonly id = 'curseforge'
  readonly displayName = 'CurseForge'
  async search(): Promise<never[]> { return [] }
  async resolve(): Promise<never> { throw new Error('Not implemented') }
  async download(): Promise<void> { throw new Error('Not implemented') }
}
