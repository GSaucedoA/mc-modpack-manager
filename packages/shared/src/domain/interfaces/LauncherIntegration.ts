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
  detect(customPath?: string): Promise<string | null>
  listProfiles(customPath?: string): Promise<LauncherProfile[]>
  createOrUpdateProfile(profile: LauncherProfile, customPath?: string): Promise<void>
  launch(profileId: string, customPath?: string): Promise<void>
}
