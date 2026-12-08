export interface ModLoaderVersion {
  id: string
  loaderVersion: string
  gameVersion: string
  stable: boolean
}

export interface ModLoaderInstallOptions {
  /** Java usado por los procesadores del instalador (NeoForge/Forge lo necesitan) */
  javaPath?: string
}

export interface ModLoader {
  readonly id: string
  readonly displayName: string

  listVersions(gameVersion: string): Promise<ModLoaderVersion[]>
  /** Versiones de Minecraft para las que el loader publica builds, más recientes primero */
  listSupportedGameVersions(): Promise<string[]>
  /**
   * Instala el loader en la carpeta raíz de Minecraft (versions/, libraries/).
   * La versión vanilla correspondiente debe estar instalada antes.
   */
  install(
    version: ModLoaderVersion,
    minecraftRoot: string,
    onProgress?: (pct: number) => void,
    options?: ModLoaderInstallOptions,
  ): Promise<void>
  isInstalled(version: ModLoaderVersion, minecraftRoot: string): Promise<boolean>
  /** Id de la carpeta en versions/ que se lanza para esta versión del loader */
  getVersionId(version: ModLoaderVersion): string
}
