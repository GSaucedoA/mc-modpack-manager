// Espejo de los tipos de electron/ipc/types.ts: el renderer no puede importar desde electron/
import type { ModLoaderVersion } from '@mc-modpack-manager/shared'

export interface LoaderInfo {
  id: string
  displayName: string
}

export interface GameVersionInfo {
  id: string
  type: 'release' | 'snapshot' | 'old'
  releaseTime: string
}

export interface VersionsApi {
  listLoaders: () => Promise<LoaderInfo[]>
  listGame: (params: { loaderId: string; includeSnapshots: boolean }) => Promise<GameVersionInfo[]>
  listLoaderVersions: (params: { loaderId: string; gameVersion: string }) => Promise<ModLoaderVersion[]>
}

export const VANILLA_LOADER_ID = 'vanilla'

export interface GameTargetValue {
  gameVersion: string
  loader: { id: string; version: string }
}
