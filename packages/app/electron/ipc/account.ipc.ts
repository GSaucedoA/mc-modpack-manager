import { app, ipcMain, safeStorage, shell } from 'electron'
import { join } from 'path'
import { AccountError, ManageAccountsUseCase } from '../application/ManageAccountsUseCase'
import { AccountVault, type CipherPort } from '../infrastructure/accounts/AccountVault'
import { MicrosoftOAuthClient } from '../infrastructure/accounts/microsoft/MicrosoftOAuthClient'
import { MinecraftAuthChain } from '../infrastructure/accounts/microsoft/MinecraftAuthChain'
import { MinecraftAuthError } from '../infrastructure/accounts/microsoft/errors'
import { IPC } from './types'
import type { AccountActionResult, AccountsOverviewIpc } from './types'

/**
 * Id público de la app registrada en Azure (no es un secreto: viaja en la URL de login).
 * MSA_CLIENT_ID en .env.local permite probar con otro registro.
 */
const DEFAULT_MSA_CLIENT_ID = '84a1a41d-1012-442e-9b8a-f08c18239612'

const electronCipher: CipherPort = {
  isAvailable: () => safeStorage.isEncryptionAvailable(),
  encrypt: text => safeStorage.encryptString(text),
  decrypt: buffer => safeStorage.decryptString(buffer),
}

let instance: ManageAccountsUseCase | null = null

/** Se crea al primer uso: app.getPath solo es válido cuando Electron ya arrancó */
export function accountsUseCase(): ManageAccountsUseCase {
  instance ??= new ManageAccountsUseCase(
    new AccountVault(join(app.getPath('userData'), 'accounts.dat'), electronCipher),
    new MicrosoftOAuthClient({
      clientId: process.env['MSA_CLIENT_ID'] || DEFAULT_MSA_CLIENT_ID,
      openBrowser: url => shell.openExternal(url),
    }),
    new MinecraftAuthChain(),
    !app.isPackaged,
  )
  return instance
}

export function toAccountErrorResult(error: unknown): { ok: false; code: string; message: string } {
  if (error instanceof MinecraftAuthError || error instanceof AccountError) {
    return { ok: false, code: error.code, message: error.message }
  }
  console.error('Error de cuenta:', error)
  return { ok: false, code: 'unknown', message: error instanceof Error ? error.message : String(error) }
}

async function withOverview(action: () => Promise<unknown>): Promise<AccountActionResult> {
  try {
    await action()
    return { ok: true, overview: await accountsUseCase().overview() }
  } catch (error) {
    return toAccountErrorResult(error)
  }
}

export function registerAccountIpcHandlers(): void {
  ipcMain.handle(IPC.ACCOUNT.OVERVIEW, (): Promise<AccountsOverviewIpc> => accountsUseCase().overview())
  ipcMain.handle(IPC.ACCOUNT.LOGIN_MICROSOFT, () => withOverview(() => accountsUseCase().loginMicrosoft()))
  ipcMain.handle(IPC.ACCOUNT.ADD_OFFLINE, (_, username: string) => withOverview(() => accountsUseCase().addOffline(username)))
  ipcMain.handle(IPC.ACCOUNT.SET_ACTIVE, (_, accountId: string) => withOverview(() => accountsUseCase().setActive(accountId)))
  ipcMain.handle(IPC.ACCOUNT.REMOVE, (_, accountId: string) => withOverview(() => accountsUseCase().remove(accountId)))
}
