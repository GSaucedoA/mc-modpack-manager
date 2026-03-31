export interface ModDependency {
  sourceId: string
  type: 'required' | 'optional' | 'incompatible'
}

export interface ModVersion {
  versionId: string
  name: string
  gameVersions: string[]
  loaders: string[]
  downloadUrl: string
  sha256: string
  fileSize: number
  dependencies: ModDependency[]
}
