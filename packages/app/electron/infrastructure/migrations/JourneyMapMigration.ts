// Implementado en feat/update-system
import type { FileMigration } from '@mc-modpack-manager/shared'
export class JourneyMapMigration implements FileMigration {
  readonly id = 'journeymap'
  readonly displayName = 'JourneyMap'
  async canApply(): Promise<boolean> { return false }
  async backup(): Promise<void> { throw new Error('Not implemented') }
  async apply(): Promise<void> { throw new Error('Not implemented') }
}
