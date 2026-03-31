export interface MigrationContext {
  instancePath: string
  oldServerIp?: string
  newServerIp?: string
  oldVersion: string
  newVersion: string
}

export interface FileMigration {
  readonly id: string
  readonly displayName: string

  canApply(context: MigrationContext): Promise<boolean>
  backup(context: MigrationContext, backupPath: string): Promise<void>
  apply(context: MigrationContext): Promise<void>
}
