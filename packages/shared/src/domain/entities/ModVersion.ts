export interface ModDependency {
  sourceId: string
  type: 'required' | 'optional' | 'incompatible'
}

export interface ModVersion {
  versionId: string
  name: string
  gameVersions: string[]
  loaders: string[]
  /** Vacío cuando el autor no permite descargas por API (ver manualDownloadPage) */
  downloadUrl: string
  /** Página donde el usuario debe descargar el archivo a mano (CurseForge con distribución desactivada) */
  manualDownloadPage?: string
  sha256: string
  fileSize: number
  dependencies: ModDependency[]
}
