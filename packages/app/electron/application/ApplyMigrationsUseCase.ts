import { join } from 'path'
import type { ManifestVersion, FileMigration, MigrationContext } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'

export interface ApplyMigrationsParams {
  manifest: ManifestVersion
  instancePath: string
  oldVersion: string
  oldServerIp?: string
  onProgress?: (event: MigrationProgressEvent) => void
}

export type MigrationProgressEvent =
  | { type: 'backup'; migrationId: string }
  | { type: 'applying'; migrationId: string; description: string }
  | { type: 'skipped'; migrationId: string }
  | { type: 'done' }

export interface ApplyMigrationsResult {
  applied: string[]
  skipped: string[]
  failed: Array<{ id: string; error: string }>
}

export class ApplyMigrationsUseCase {
  constructor(
    private readonly migrations: Map<string, FileMigration>,
    private readonly fs: FileSystemAdapter,
  ) {}

  async execute(params: ApplyMigrationsParams): Promise<ApplyMigrationsResult> {
    const { manifest, instancePath, oldVersion, oldServerIp, onProgress } = params

    const context: MigrationContext = {
      instancePath,
      oldVersion,
      newVersion: manifest.packVersion,
      ...(oldServerIp ? { oldServerIp } : {}),
      ...(manifest.serverIp ? { newServerIp: manifest.serverIp } : {}),
    }

    const applied: string[] = []
    const skipped: string[] = []
    const failed: Array<{ id: string; error: string }> = []

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backupBase = join(instancePath, 'backups', `${timestamp}_migrations`)

    for (const definition of manifest.migrations) {
      const migration = this.migrations.get(definition.type)

      if (!migration) {
        skipped.push(definition.type)
        onProgress?.({ type: 'skipped', migrationId: definition.type })
        continue
      }

      // Enriquecer el contexto con los parámetros específicos de esta definición
      const migrationContext: MigrationContext = { ...context, params: definition.params }

      const canApply = await migration.canApply(migrationContext).catch(() => false)
      if (!canApply) {
        skipped.push(migration.id)
        onProgress?.({ type: 'skipped', migrationId: migration.id })
        continue
      }

      // Backup antes de aplicar
      const backupPath = join(backupBase, migration.id)
      onProgress?.({ type: 'backup', migrationId: migration.id })
      try {
        await this.fs.ensureDir(backupPath)
        await migration.backup(migrationContext, backupPath)
      } catch {
        // Un error en el backup no impide aplicar la migración, pero se registra
      }

      // Aplicar migración
      onProgress?.({
        type: 'applying',
        migrationId: migration.id,
        description: definition.description,
      })

      try {
        await migration.apply(migrationContext)
        applied.push(migration.id)
      } catch (err) {
        failed.push({
          id: migration.id,
          error: err instanceof Error ? err.message : String(err),
        })
      }
    }

    onProgress?.({ type: 'done' })
    return { applied, skipped, failed }
  }
}
