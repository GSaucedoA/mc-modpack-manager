import type { Account, AccountSession, AccountType } from '../entities/Account'

export interface AccountProvider {
  readonly id: AccountType
  readonly displayName: string

  login(): Promise<Account>
  /** Devuelve una sesión válida, refrescando el token si hace falta. */
  getSession(accountId: string): Promise<AccountSession>
  logout(accountId: string): Promise<void>
}
