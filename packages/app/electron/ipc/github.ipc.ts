import { readFile } from 'fs/promises'
import { app, clipboard, ipcMain, shell } from 'electron'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import { GitHubDeviceAuthService } from '../infrastructure/GitHubDeviceAuthService'
import { IPC } from './types'
import type { ValidatePatResult, GetUserResult, GitHubDeviceCode } from './types'

/**
 * Client ID de la OAuth App de GitHub del launcher. Es público: con device flow
 * no hace falta (ni existe) un secreto de cliente.
 * TODO(Astilla): poner aquí el Client ID de tu OAuth App, con "Enable Device Flow" activado.
 */
const GITHUB_CLIENT_ID = ''

/** GITHUB_CLIENT_ID en .env.local solo se respeta en desarrollo, para probar con otra OAuth App propia. */
function githubClientId(): string {
  if (app.isPackaged) return GITHUB_CLIENT_ID
  return process.env['GITHUB_CLIENT_ID'] || GITHUB_CLIENT_ID
}

const GITHUB_DEVICE_PAGE = /^https:\/\/github\.com\/login\/device(\/|$)/

export function registerGithubIpcHandlers(github: GitHubAdapter): void {
  let deviceAuth: GitHubDeviceAuthService | null = null

  /**
   * Paso 1 del device flow: pide un código a GitHub, lo copia al portapapeles
   * y abre github.com/login/device para que el usuario lo escriba ahí.
   */
  ipcMain.handle(IPC.GITHUB.LOGIN_START, async (): Promise<GitHubDeviceCode> => {
    deviceAuth?.cancel()
    deviceAuth = new GitHubDeviceAuthService({ clientId: githubClientId() })
    const info = await deviceAuth.start()
    clipboard.writeText(info.userCode)
    if (GITHUB_DEVICE_PAGE.test(info.verificationUri)) {
      await shell.openExternal(info.verificationUri)
    }
    return info
  })

  /** Paso 2: espera a que el usuario autorice en GitHub y devuelve el token. */
  ipcMain.handle(IPC.GITHUB.LOGIN_WAIT, async (): Promise<string> => {
    if (!deviceAuth) throw new Error('No hay un inicio de sesión de GitHub en curso.')
    return deviceAuth.waitForToken()
  })

  ipcMain.handle(IPC.GITHUB.LOGIN_CANCEL, async (): Promise<void> => {
    deviceAuth?.cancel()
    deviceAuth = null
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
