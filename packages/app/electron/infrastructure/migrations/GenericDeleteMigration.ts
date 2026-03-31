// Implementado en feat/update-system
import type { FileMigration } from '@mc-modpack-manager/shared'
export class GenericDeleteMigration implements FileMigration {
  readonly id = 'generic-delete'
  readonly displayName = 'Eliminación genérica de archivos'
  async canApply(): Promise<boolean> { return false }
  async backup(): Promise<void> { throw new Error('Not implemented') }
  async apply(): Promise<void> { throw new Error('Not implemented') }
}
