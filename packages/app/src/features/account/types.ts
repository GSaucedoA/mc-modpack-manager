// Espejo de los tipos de electron/ipc/types.ts: el renderer no puede importar desde electron/

export interface AccountSummary {
  id: string
  type: 'microsoft' | 'offline'
  username: string
  uuid: string
  ownsGame: boolean
}

export interface AccountsOverview {
  accounts: AccountSummary[]
  activeAccountId: string | null
  /** El modo sin conexión se habilita tras un login de Microsoft con el juego comprado */
  offlineUnlocked: boolean
}

export type AccountActionResult =
  | { ok: true; overview: AccountsOverview }
  | { ok: false; code: string; message: string }

export interface AccountApi {
  overview: () => Promise<AccountsOverview>
  loginMicrosoft: () => Promise<AccountActionResult>
  addOffline: (username: string) => Promise<AccountActionResult>
  setActive: (accountId: string) => Promise<AccountActionResult>
  remove: (accountId: string) => Promise<AccountActionResult>
}
