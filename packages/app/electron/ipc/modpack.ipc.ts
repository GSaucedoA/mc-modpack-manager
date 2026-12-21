import { ipcMain } from 'electron'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import { CheckModpackUpdateUseCase } from '../application/CheckModpackUpdateUseCase'
import { CreateModpackRepoUseCase } from '../application/CreateModpackRepoUseCase'
import { ScanLocalInstanceUseCase } from '../application/ScanLocalInstanceUseCase'
import { FindModpackReposUseCase } from '../application/FindModpackReposUseCase'
import { IPC } from './types'
import type {
  CheckUpdateParams,
  CheckUpdateResult,
  CreateRepoParams,
  ConnectRepoParams,
  RepoResult,
  FoundModpackRepo,
} from './types'
import type { ManifestVersion } from '@mc-modpack-manager/shared'

export function registerModpackIpcHandlers(
  github: GitHubAdapter,
  fs: FileSystemAdapter,
): void {
  const checkUpdate = new CheckModpackUpdateUseCase(github)
  const createRepo = new CreateModpackRepoUseCase(github)
  const scanLocal = new ScanLocalInstanceUseCase(fs)
  const findRepos = new FindModpackReposUseCase(github)

  ipcMain.handle(
    IPC.MODPACK.CHECK_UPDATE,
    async (_, { githubPat, ...params }: CheckUpdateParams): Promise<CheckUpdateResult> => {
      if (githubPat) github.authenticate(githubPat)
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

  ipcMain.handle(
    IPC.MODPACK.FIND_REPOS,
    async (_, githubPat: string): Promise<FoundModpackRepo[]> => {
      github.authenticate(githubPat)
      return findRepos.execute()
    },
  )

  ipcMain.handle(
    IPC.MODPACK.SCAN_LOCAL,
    async (_, instancePath: string): Promise<ManifestVersion> => {
      return scanLocal.execute(instancePath)
    },
  )
}
