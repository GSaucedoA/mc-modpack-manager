import { ipcMain } from 'electron'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import { CheckModpackUpdateUseCase } from '../application/CheckModpackUpdateUseCase'
import { CreateModpackRepoUseCase } from '../application/CreateModpackRepoUseCase'
import { IPC } from './types'
import type {
  CheckUpdateParams,
  CheckUpdateResult,
  CreateRepoParams,
  ConnectRepoParams,
  RepoResult,
} from './types'

export function registerModpackIpcHandlers(adapter: GitHubAdapter): void {
  const checkUpdate = new CheckModpackUpdateUseCase(adapter)
  const createRepo = new CreateModpackRepoUseCase(adapter)

  ipcMain.handle(
    IPC.MODPACK.CHECK_UPDATE,
    async (_, params: CheckUpdateParams): Promise<CheckUpdateResult> => {
      return checkUpdate.execute(params)
    },
  )

  ipcMain.handle(
    IPC.MODPACK.CREATE_REPO,
    async (_, params: CreateRepoParams): Promise<RepoResult> => {
      return createRepo.execute({ action: 'create', repoName: params.repoName })
    },
  )

  ipcMain.handle(
    IPC.MODPACK.CONNECT_REPO,
    async (_, params: ConnectRepoParams): Promise<RepoResult> => {
      return createRepo.execute({ action: 'connect', owner: params.owner, repoName: params.repoName })
    },
  )
}
