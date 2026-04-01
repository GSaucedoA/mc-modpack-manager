import { join } from 'path'
import { existsSync } from 'fs'
import type { FileMigration, MigrationContext } from '@mc-modpack-manager/shared'
import { FileSystemAdapter } from '../FileSystemAdapter'

/**
 * Elimina un archivo o directorio dentro de la instancia.
 *
 * Parámetros esperados en MigrationDefinition.params:
 *   - target: ruta relativa al instancePath del archivo/directorio a eliminar
 */
export class GenericDeleteMigration implements FileMigration {
  readonly id = 'generic-delete'
  readonly displayName = 'Eliminación genérica de archivos'

  private readonly fs = new FileSystemAdapter()

  async canApply(context: MigrationContext): Promise<boolean> {
    const target = this.resolveTarget(context)
    return target !== null && existsSync(target)
  }

  async backup(context: MigrationContext, backupPath: string): Promise<void> {
    const target = this.resolveTarget(context)
    if (!target || !existsSync(target)) return
    await this.fs.copyDir(target, join(backupPath, 'deleted'))
  }

  async apply(context: MigrationContext): Promise<void> {
    const target = this.resolveTarget(context)

    if (!target) {
      throw new Error('GenericDeleteMigration requiere el parámetro "target"')
    }
    if (!existsSync(target)) return // Ya no existe — nada que hacer

    await this.fs.remove(target)
  }

  private resolveTarget(context: MigrationContext): string | null {
    const target = context.params?.['target']
    if (!target) return null
    return join(context.instancePath, target)
  }
}
