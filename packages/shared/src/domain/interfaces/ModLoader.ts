export interface ModLoaderVersion {
  id: string
  loaderVersion: string
  gameVersion: string
  stable: boolean
}

export interface ModLoader {
  readonly id: string
  readonly displayName: string

  listVersions(gameVersion: string): Promise<ModLoaderVersion[]>
  install(
    version: ModLoaderVersion,
    instancePath: string,
    onProgress?: (pct: number) => void,
  ): Promise<void>
  isInstalled(version: ModLoaderVersion, instancePath: string): Promise<boolean>
}
