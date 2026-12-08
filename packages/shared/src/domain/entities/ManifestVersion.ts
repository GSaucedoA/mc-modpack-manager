export interface ManifestMod {
  filename: string
  sourceId: string
  versionId: string
  /** Versión amigable para mostrar al usuario (ej: 4.1.4) */
  versionDisplay?: string
  /** Si es true, este mod no se actualizará automáticamente */
  pinned?: boolean
  source: 'curseforge' | 'modrinth' | 'local'
  side: 'client' | 'server' | 'both'
  sha256: string
  /**
   * Enlace directo de descarga, fijado al publicar. Presente en mods 'local' (asset del release)
   * y 'curseforge' (CDN público), para que los jugadores no necesiten API key de CurseForge.
   */
  downloadUrl?: string
  /** El autor no permite descargas por API: el jugador debe bajarlo a mano desde esta página */
  manualDownloadPage?: string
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
