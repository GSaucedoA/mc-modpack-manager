import { join } from 'path'
import { existsSync } from 'fs'
import type { FileMigration, MigrationContext } from '@mc-modpack-manager/shared'
import { FileSystemAdapter } from '../FileSystemAdapter'

/**
 * Copia uno o más archivos/directorios dentro de la instancia.
 *
 * Parámetros esperados en MigrationDefinition.params:
 *   - src: ruta relativa al instancePath del origen
 *   - dest: ruta relativa al instancePath del destino
 */
export class GenericCopyMigration implements FileMigration {
  readonly id = 'generic-copy'
  readonly displayName = 'Copia genérica de archivos'

  private readonly fs = new FileSystemAdapter()

  async canApply(context: MigrationContext): Promise<boolean> {
    const src = this.resolveSrc(context)
    return src !== null && existsSync(src)
  }

  async backup(context: MigrationContext, backupPath: string): Promise<void> {
    const src = this.resolveSrc(context)
    if (!src || !existsSync(src)) return
    await this.fs.copyDir(src, join(backupPath, 'src'))
  }

  async apply(context: MigrationContext): Promise<void> {
    const src = this.resolveSrc(context)
    const dest = this.resolveDest(context)

    if (!src || !dest) {
      throw new Error('GenericCopyMigration requiere parámetros "src" y "dest"')
    }
    if (!existsSync(src)) {
      throw new Error(`Origen no encontrado: ${src}`)
    }

    await this.fs.copyDir(src, dest)
  }

  private resolveSrc(context: MigrationContext): string | null {
    const src = context.params?.['src']
    if (!src) return null
    return join(context.instancePath, src)
  }

  private resolveDest(context: MigrationContext): string | null {
    const dest = context.params?.['dest']
    if (!dest) return null
    return join(context.instancePath, dest)
  }
}
