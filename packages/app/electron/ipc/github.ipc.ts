import { readFile } from 'fs/promises'
import { ipcMain } from 'electron'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import { GitHubAuthService } from '../infrastructure/GitHubAuthService'
import { IPC } from './types'
import type { ValidatePatResult, GetUserResult } from './types'

// Obtener configuración de OAuth de forma dinámica para asegurar que dotenv esté cargado
function getOAuthConfig() {
  return {
    clientId: process.env.GITHUB_CLIENT_ID || '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    port: parseInt(process.env.OAUTH_PORT || '3456', 10)
  }
}

export function registerGithubIpcHandlers(github: GitHubAdapter): void {
  /**
   * Inicia el flujo OAuth mediante servidor local temporal.
   */
  ipcMain.handle(IPC.GITHUB.LOGIN, async () => {
    const authService = new GitHubAuthService(getOAuthConfig())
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
