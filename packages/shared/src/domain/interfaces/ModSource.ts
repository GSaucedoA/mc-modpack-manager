import type { ModVersion } from '../entities/ModVersion'

export interface ModSearchResult {
  sourceId: string
  name: string
  description: string
  iconUrl?: string
  versions: ModVersion[]
}

export interface ModSource {
  readonly id: string
  readonly displayName: string

  search(query: string, gameVersion: string, loader: string): Promise<ModSearchResult[]>
  resolve(sourceId: string, versionId: string): Promise<ModVersion>
  download(
    version: ModVersion,
    destPath: string,
    onProgress?: (pct: number) => void,
  ): Promise<void>
}
