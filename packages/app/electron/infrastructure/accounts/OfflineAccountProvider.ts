import { createHash } from 'crypto'
import type { Account, AccountProvider, AccountSession } from '@mc-modpack-manager/shared'

/**
 * Mismo UUID que genera el servidor de Minecraft en modo offline
 * (UUID v3 de "OfflinePlayer:<nombre>"), para que el inventario coincida entre sesiones.
 */
export function offlineUuid(username: string): string {
  const bytes = createHash('md5').update(`OfflinePlayer:${username}`).digest()
  bytes[6] = (bytes[6]! & 0x0f) | 0x30
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  return bytes.toString('hex')
}

export class UnknownOfflineAccountError extends Error {
  constructor(readonly accountId: string) {
    super(`No existe la cuenta offline ${accountId}`)
    this.name = 'UnknownOfflineAccountError'
  }
}

/**
 * Solo para desarrollo en la Fase 11. La política de producción (offline solo tras un login
 * de Microsoft con el juego comprado) llega en la Fase 12.
 */
export class OfflineAccountProvider implements AccountProvider {
  readonly id = 'offline' as const
  readonly displayName = 'Sin conexión'

  private readonly account: Account

  constructor(username: string) {
    const uuid = offlineUuid(username)
    this.account = { id: `offline-${uuid}`, type: 'offline', username, uuid, ownsGame: false }
  }

  async login(): Promise<Account> {
    return this.account
  }

  async getSession(accountId: string): Promise<AccountSession> {
    if (accountId !== this.account.id) throw new UnknownOfflineAccountError(accountId)
    return { account: this.account, accessToken: '0', expiresAt: Number.MAX_SAFE_INTEGER }
  }

  async logout(): Promise<void> {}
}
