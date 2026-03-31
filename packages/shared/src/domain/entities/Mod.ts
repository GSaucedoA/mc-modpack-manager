export interface Mod {
  filename: string
  source: 'curseforge' | 'modrinth' | 'local'
  /** ID del mod en la plataforma de origen */
  sourceId: string
  versionId: string
  side: 'client' | 'server' | 'both'
  sha256: string
  /** Solo presente cuando source es 'local' */
  downloadUrl?: string
}
