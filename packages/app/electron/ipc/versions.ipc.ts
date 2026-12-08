import { ipcMain } from 'electron'
import type { ModLoaderVersion } from '@mc-modpack-manager/shared'
import { ListVersionsUseCase, type GameVersionInfo, type LoaderInfo } from '../application/ListVersionsUseCase'
import { MojangVersionSource } from '../infrastructure/game-launcher/MojangVersionSource'
import { modLoaders } from '../infrastructure/mod-loaders/registry'
import { IPC } from './types'
import type { ListGameVersionsIpcParams, ListLoaderVersionsIpcParams } from './types'

const useCase = new ListVersionsUseCase(new MojangVersionSource(), modLoaders)

export function registerVersionsIpcHandlers(): void {
  ipcMain.handle(IPC.VERSIONS.LIST_LOADERS, (): LoaderInfo[] => useCase.listLoaders())

  ipcMain.handle(
    IPC.VERSIONS.LIST_GAME,
    (_, params: ListGameVersionsIpcParams): Promise<GameVersionInfo[]> => useCase.listGameVersions(params),
  )

  ipcMain.handle(
    IPC.VERSIONS.LIST_LOADER_VERSIONS,
    (_, params: ListLoaderVersionsIpcParams): Promise<ModLoaderVersion[]> =>
      useCase.listLoaderVersions(params.loaderId, params.gameVersion),
  )
}
