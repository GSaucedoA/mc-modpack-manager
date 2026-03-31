export interface LauncherProfile {
  id: string
  name: string
  instancePath: string
  gameVersion: string
  loaderVersion: string
}

export interface LauncherIntegration {
  readonly id: string
  readonly displayName: string

  /** Retorna la ruta de instalación o null si el launcher no está instalado */
  detect(): Promise<string | null>
  listProfiles(): Promise<LauncherProfile[]>
  createOrUpdateProfile(profile: LauncherProfile): Promise<void>
  launch(profileId: string): Promise<void>
}
