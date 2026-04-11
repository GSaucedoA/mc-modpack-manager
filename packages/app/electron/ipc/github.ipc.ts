import { readFile } from 'fs/promises'
import { ipcMain } from 'electron'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import { GitHubAuthService } from '../infrastructure/GitHubAuthService'
import { IPC } from './types'
import type { ValidatePatResult, GetUserResult } from './types'

// Identificadores de la aplicación (Placeholder para desarrollo)
const OAUTH_CONFIG = {
  clientId: 'Ov23liYvskatSkkhGeMc', // Reemplazar por el real
  clientSecret: '0686db00600cf060fb600ec060dc060000000000', // Reemplazar por el real
  port: 3456
}

export function registerGithubIpcHandlers(github: GitHubAdapter): void {
  /**
   * Inicia el flujo OAuth mediante servidor local temporal.
   */
  ipcMain.handle(IPC.GITHUB.LOGIN, async () => {
    const authService = new GitHubAuthService(OAUTH_CONFIG)
    return authService.login()
  })

  /**
   * Valida un PAT creando una instancia temporal.
   */
  ipcMain.handle(IPC.GITHUB.VALIDATE_PAT, async (_, pat: string): Promise<ValidatePatResult> => {
    try {
      const user = await github.getAuthenticatedUser(pat)
      return { valid: true, login: user.login, avatarUrl: user.avatarUrl }
    } catch {
      return { valid: false }
    }
  })

  /**
   * Autentica con el PAT y devuelve el perfil del usuario.
   */
  ipcMain.handle(IPC.GITHUB.GET_USER, async (_, pat: string): Promise<GetUserResult> => {
    github.authenticate(pat)
    const user = await github.getAuthenticatedUser()
    return user
  })

  ipcMain.handle(IPC.GITHUB.LIST_RELEASES, async (_, { owner, repo }) => {
    return github.listReleases(owner, repo)
  })

  ipcMain.handle(IPC.GITHUB.CREATE_RELEASE, async (_, { owner, repo, tag, name, body }) => {
    return github.createRelease(owner, repo, tag, name, body)
  })

  ipcMain.handle(IPC.GITHUB.UPLOAD_ASSET, async (_, { owner, repo, releaseId, name: assetName, path: assetPath }) => {
    const assetData = await readFile(assetPath)
    return github.uploadAsset(owner, repo, releaseId, assetName, assetData)
  })
}
