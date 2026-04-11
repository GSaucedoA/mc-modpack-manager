export interface ManifestMod {
  filename: string
  sourceId: string
  versionId: string
  source: 'curseforge' | 'modrinth' | 'local'
  side: 'client' | 'server' | 'both'
  sha256: string
  /** Solo presente cuando source es 'local' y el mod ya ha sido publicado */
  downloadUrl?: string
  /** Solo presente durante el borrador en el panel de admin */
  localPath?: string
}

export interface MigrationDefinition {
  type: string
  params: Record<string, string>
  description: string
}

export interface ManifestVersion {
  packVersion: string
  packName: string
  gameVersion: string
  loader: {
    id: string
    version: string
  }
  serverIp: string
  changelog: string
  /** Versión mínima de MCModPackManager requerida para usar este modpack */
  minimumAppVersion: string
  mods: ManifestMod[]
  migrations: MigrationDefinition[]
  /** URL de overrides.zip en el mismo release de GitHub */
  overridesUrl?: string
}
