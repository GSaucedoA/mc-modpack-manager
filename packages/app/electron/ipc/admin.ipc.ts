import { ipcMain } from 'electron'
import { IPC } from './types'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import { PublishReleaseUseCase } from '../application/PublishReleaseUseCase'
import { GenerateServerModsUseCase } from '../application/GenerateServerModsUseCase'
import { PelicanServerInteractor } from '../infrastructure/server-interactors/PelicanServerInteractor'

export function registerAdminIpcHandlers(
  github: GitHubAdapter,
  fs: FileSystemAdapter
): void {
  const publishUseCase = new PublishReleaseUseCase(github)
  const generateServerModsUseCase = new GenerateServerModsUseCase(fs)

  ipcMain.handle(IPC.ADMIN.PUBLISH_RELEASE, async (_, params) => {
    return publishUseCase.execute(params)
  })

  ipcMain.handle(IPC.ADMIN.GENERATE_SERVER_MODS, async (_, { manifest }) => {
    return generateServerModsUseCase.execute(manifest)
  })

  ipcMain.handle(IPC.ADMIN.SYNC_TO_SERVER, async (_, { zipPath, serverUrl, apiKey, serverId }) => {
    const pelican = new PelicanServerInteractor({
      baseUrl: serverUrl,
      apiKey: apiKey,
      serverId: serverId
    })
    
    return pelican.uploadServerMods(zipPath)
  })
}
