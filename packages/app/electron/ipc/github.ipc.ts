import { readFile } from 'fs/promises'
import { ipcMain } from 'electron'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import { IPC } from './types'
import type { ValidatePatResult, GetUserResult } from './types'

export function registerGithubIpcHandlers(adapter: GitHubAdapter): void {
  /**
   * Valida un PAT creando una instancia temporal (sin modificar el estado del adaptador).
   * Retorna si es válido y el login del usuario autenticado.
   */
  ipcMain.handle(IPC.GITHUB.VALIDATE_PAT, async (_, pat: string): Promise<ValidatePatResult> => {
    try {
      const user = await adapter.getAuthenticatedUser(pat)
      return { valid: true, login: user.login, avatarUrl: user.avatarUrl }
    } catch {
      return { valid: false }
    }
  })

  /**
   * Autentica con el PAT y devuelve el perfil del usuario.
   * Guarda el PAT en el adaptador para uso posterior.
   */
  ipcMain.handle(IPC.GITHUB.GET_USER, async (_, pat: string): Promise<GetUserResult> => {
    adapter.authenticate(pat)
    const user = await adapter.getAuthenticatedUser()
    return user
  })

  ipcMain.handle(IPC.GITHUB.LIST_RELEASES, async (_, { owner, repo }) => {
    return adapter.listReleases(owner, repo)
  })

  ipcMain.handle(IPC.GITHUB.CREATE_RELEASE, async (_, { owner, repo, tag, name, body }) => {
    return adapter.createRelease(owner, repo, tag, name, body)
  })

  ipcMain.handle(IPC.GITHUB.UPLOAD_ASSET, async (_, { owner, repo, releaseId, name: assetName, path: assetPath }) => {
    const assetData = await readFile(assetPath)
    return adapter.uploadAsset(owner, repo, releaseId, assetName, assetData)
  })
}
