import type { Account, AccountSession } from '@mc-modpack-manager/shared'

// ─── Puertos ──────────────────────────────────────────────────────────────────

export interface StoredAccount {
  account: Account
  microsoftRefreshToken?: string
  minecraftAccessToken?: string
  /** Epoch en milisegundos */
  minecraftExpiresAt?: number
}

export interface AccountVaultData {
  accounts: StoredAccount[]
  activeAccountId: string | null
}

export interface AccountVaultPort {
  read(): Promise<AccountVaultData>
  write(data: AccountVaultData): Promise<void>
}

export interface MicrosoftAuthPort {
  login(): Promise<{ accessToken: string; refreshToken: string }>
  refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }>
}

export interface MinecraftAuthPort {
  login(microsoftAccessToken: string): Promise<{
    accessToken: string
    expiresAt: number
    profile: { id: string; name: string }
  }>
}

// ─── Errores ──────────────────────────────────────────────────────────────────

export type AccountErrorCode = 'unknown-account' | 'not-verified'

export class AccountError extends Error {
  constructor(
    readonly code: AccountErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'AccountError'
  }
}

export interface AccountsOverview {
  accounts: Account[]
  activeAccountId: string | null
}

/** Se renueva antes de que caduque para no cortar el lanzamiento */
const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000

// ─── Use case ─────────────────────────────────────────────────────────────────

export class ManageAccountsUseCase {
  constructor(
    private readonly vault: AccountVaultPort,
    private readonly microsoft: MicrosoftAuthPort,
    private readonly minecraft: MinecraftAuthPort,
  ) {}

  async overview(): Promise<AccountsOverview> {
    const data = await this.vault.read()
    return {
      accounts: data.accounts.map(s => s.account),
      activeAccountId: data.activeAccountId,
    }
  }

  async loginMicrosoft(): Promise<Account> {
    const tokens = await this.microsoft.login()
    const minecraft = await this.minecraft.login(tokens.accessToken)
    const account: Account = {
      id: `microsoft-${minecraft.profile.id}`,
      type: 'microsoft',
      username: minecraft.profile.name,
      uuid: minecraft.profile.id,
      ownsGame: true,
    }

    const data = await this.vault.read()
    upsert(data, {
      account,
      microsoftRefreshToken: tokens.refreshToken,
      minecraftAccessToken: minecraft.accessToken,
      minecraftExpiresAt: minecraft.expiresAt,
    })
    data.activeAccountId = account.id
    await this.vault.write(data)
    return account
  }

  async setActive(accountId: string): Promise<void> {
    const data = await this.vault.read()
    findStored(data, accountId)
    data.activeAccountId = accountId
    await this.vault.write(data)
  }

  async remove(accountId: string): Promise<void> {
    const data = await this.vault.read()
    data.accounts = data.accounts.filter(s => s.account.id !== accountId)
    if (data.activeAccountId === accountId) data.activeAccountId = data.accounts[0]?.account.id ?? null
    await this.vault.write(data)
  }

  /**
   * Sesión lista para lanzar el juego; renueva los tokens de Microsoft si hace falta.
   * Cada renovación vuelve a pasar por Minecraft Services, que confirma otra vez que la cuenta tiene el juego.
   */
  async getSession(accountId: string): Promise<AccountSession> {
    const data = await this.vault.read()
    const stored = findStored(data, accountId)

    if (stored.account.type !== 'microsoft' || !stored.account.ownsGame) {
      throw new AccountError('not-verified', 'Esta cuenta no tiene la compra de Minecraft verificada. Inicia sesión con Microsoft.')
    }

    if (stored.minecraftAccessToken && (stored.minecraftExpiresAt ?? 0) - TOKEN_REFRESH_MARGIN_MS > Date.now()) {
      return { account: stored.account, accessToken: stored.minecraftAccessToken, expiresAt: stored.minecraftExpiresAt! }
    }
    return this.refreshSession(data, stored)
  }

  private async refreshSession(data: AccountVaultData, stored: StoredAccount): Promise<AccountSession> {
    if (!stored.microsoftRefreshToken) {
      throw new AccountError('unknown-account', 'La cuenta no tiene sesión guardada. Vuelve a iniciar sesión con Microsoft.')
    }
    const tokens = await this.microsoft.refresh(stored.microsoftRefreshToken)
    const minecraft = await this.minecraft.login(tokens.accessToken)

    const refreshed: StoredAccount = {
      account: { ...stored.account, username: minecraft.profile.name, ownsGame: true },
      microsoftRefreshToken: tokens.refreshToken,
      minecraftAccessToken: minecraft.accessToken,
      minecraftExpiresAt: minecraft.expiresAt,
    }
    upsert(data, refreshed)
    await this.vault.write(data)
    return { account: refreshed.account, accessToken: minecraft.accessToken, expiresAt: minecraft.expiresAt }
  }
}

function findStored(data: AccountVaultData, accountId: string): StoredAccount {
  const stored = data.accounts.find(s => s.account.id === accountId)
  if (!stored) throw new AccountError('unknown-account', 'La cuenta ya no existe.')
  return stored
}

function upsert(data: AccountVaultData, stored: StoredAccount): void {
  const index = data.accounts.findIndex(s => s.account.id === stored.account.id)
  if (index >= 0) data.accounts[index] = stored
  else data.accounts.push(stored)
}
