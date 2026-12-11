import { dirname } from 'path'
import { mkdir, readFile, writeFile } from 'fs/promises'
import type { AccountVaultData, AccountVaultPort } from '../../application/ManageAccountsUseCase'

export interface CipherPort {
  isAvailable(): boolean
  encrypt(plainText: string): Buffer
  decrypt(encrypted: Buffer): string
}

const EMPTY: AccountVaultData = { accounts: [], activeAccountId: null }

/**
 * Cuentas y tokens cifrados con el llavero del sistema (safeStorage de Electron).
 * Si el sistema no ofrece cifrado (Linux sin llavero), todo queda solo en memoria:
 * se pierde al cerrar la app, pero nunca se escribe un token en texto plano.
 */
export class AccountVault implements AccountVaultPort {
  private cache: AccountVaultData | null = null

  constructor(
    private readonly filePath: string,
    private readonly cipher: CipherPort,
  ) {}

  async read(): Promise<AccountVaultData> {
    if (this.cache) return structuredClone(this.cache)
    this.cache = await this.load()
    return structuredClone(this.cache)
  }

  async write(data: AccountVaultData): Promise<void> {
    this.cache = structuredClone(data)
    if (!this.cipher.isAvailable()) return
    await mkdir(dirname(this.filePath), { recursive: true })
    await writeFile(this.filePath, this.cipher.encrypt(JSON.stringify(data)))
  }

  private async load(): Promise<AccountVaultData> {
    if (!this.cipher.isAvailable()) return structuredClone(EMPTY)
    try {
      const raw = JSON.parse(this.cipher.decrypt(await readFile(this.filePath))) as Partial<AccountVaultData>
      return withoutUnverifiedAccounts(raw)
    } catch {
      // Archivo inexistente o cifrado con otro usuario/equipo: se empieza de cero
      return structuredClone(EMPTY)
    }
  }
}

/**
 * Versiones anteriores guardaban perfiles "sin conexión". Ya no existen: al leer el archivo
 * se descarta todo lo que no sea una cuenta de Microsoft con la compra verificada.
 */
function withoutUnverifiedAccounts(raw: Partial<AccountVaultData>): AccountVaultData {
  const accounts = (raw.accounts ?? []).filter(s => s.account?.type === 'microsoft' && s.account.ownsGame)
  const activeAccountId = accounts.some(s => s.account.id === raw.activeAccountId)
    ? (raw.activeAccountId ?? null)
    : (accounts[0]?.account.id ?? null)
  return { accounts, activeAccountId }
}
