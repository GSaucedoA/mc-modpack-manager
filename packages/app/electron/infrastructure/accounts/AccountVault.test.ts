import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtemp, readFile, rm } from 'fs/promises'
import { existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { AccountVault, type CipherPort } from './AccountVault'

// Cifrado de mentira: invierte los bytes, suficiente para comprobar que no se guarda texto plano
const fakeCipher = (available = true): CipherPort => ({
  isAvailable: () => available,
  encrypt: text => Buffer.from(text).reverse(),
  decrypt: buffer => Buffer.from(buffer).reverse().toString(),
})

const sample = {
  accounts: [{ account: { id: 'a', type: 'microsoft' as const, username: 'Steve', uuid: 'u', ownsGame: true }, microsoftRefreshToken: 'secret-refresh' }],
  activeAccountId: 'a',
  offlineUnlocked: true,
}

describe('AccountVault', () => {
  let dir: string

  beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'mcmm-vault-')) })
  afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

  it('should never write tokens in plain text', async () => {
    const file = join(dir, 'accounts.dat')
    await new AccountVault(file, fakeCipher()).write(sample)

    expect((await readFile(file)).toString()).not.toContain('secret-refresh')
    expect(await new AccountVault(file, fakeCipher()).read()).toEqual(sample)
  })

  it('should keep accounts only in memory when the system has no encryption', async () => {
    const file = join(dir, 'accounts.dat')
    const vault = new AccountVault(file, fakeCipher(false))

    await vault.write(sample)

    expect(existsSync(file)).toBe(false)
    expect((await vault.read()).activeAccountId).toBe('a')
  })

  it('should start empty when the file cannot be decrypted', async () => {
    const vault = new AccountVault(join(dir, 'missing.dat'), fakeCipher())

    expect(await vault.read()).toEqual({ accounts: [], activeAccountId: null, offlineUnlocked: false })
  })
})
