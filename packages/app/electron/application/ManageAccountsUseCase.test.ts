import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ManageAccountsUseCase,
  AccountError,
  type AccountVaultData,
  type AccountVaultPort,
  type MicrosoftAuthPort,
  type MinecraftAuthPort,
} from './ManageAccountsUseCase'

function memoryVault(initial?: Partial<AccountVaultData>): AccountVaultPort & { data: AccountVaultData } {
  const vault = {
    data: { accounts: [], activeAccountId: null, ...initial } as AccountVaultData,
    read: async () => structuredClone(vault.data),
    write: async (data: AccountVaultData) => { vault.data = structuredClone(data) },
  }
  return vault
}

function setup(options: { initial?: Partial<AccountVaultData> } = {}) {
  const vault = memoryVault(options.initial)
  const microsoft: MicrosoftAuthPort = {
    login: vi.fn().mockResolvedValue({ accessToken: 'ms-1', refreshToken: 'refresh-1' }),
    refresh: vi.fn().mockResolvedValue({ accessToken: 'ms-2', refreshToken: 'refresh-2' }),
  }
  const minecraft: MinecraftAuthPort = {
    login: vi.fn().mockResolvedValue({ accessToken: 'mc-token', expiresAt: Date.now() + 86_400_000, profile: { id: 'uuid1', name: 'Steve' } }),
  }
  const useCase = new ManageAccountsUseCase(vault, microsoft, minecraft)
  return { useCase, vault, microsoft, minecraft }
}

describe('ManageAccountsUseCase', () => {
  beforeEach(() => vi.clearAllMocks())

  it('should offer no way to add an account without signing in with Microsoft', () => {
    const { useCase } = setup()

    expect('addOffline' in useCase).toBe(false)
  })

  it('should save the verified Microsoft account and make it active', async () => {
    const { useCase, vault } = setup()

    const account = await useCase.loginMicrosoft()

    expect(account).toMatchObject({ id: 'microsoft-uuid1', type: 'microsoft', username: 'Steve', ownsGame: true })
    expect(vault.data.activeAccountId).toBe('microsoft-uuid1')
    expect(vault.data.accounts[0]?.microsoftRefreshToken).toBe('refresh-1')
  })

  it('should not save anything when Minecraft Services says the account does not own the game', async () => {
    const { useCase, vault, minecraft } = setup()
    vi.mocked(minecraft.login).mockRejectedValue(new Error('not-owned'))

    await expect(useCase.loginMicrosoft()).rejects.toThrow('not-owned')
    expect(vault.data.accounts).toHaveLength(0)
  })

  it('should reuse a valid Minecraft token without contacting Microsoft', async () => {
    const { useCase, microsoft } = setup()
    const account = await useCase.loginMicrosoft()

    const session = await useCase.getSession(account.id)

    expect(session.accessToken).toBe('mc-token')
    expect(microsoft.refresh).not.toHaveBeenCalled()
  })

  it('should refresh an expired session, checking ownership again, and store the new refresh token', async () => {
    const { useCase, vault, microsoft, minecraft } = setup()
    const account = await useCase.loginMicrosoft()
    vault.data.accounts[0]!.minecraftExpiresAt = Date.now() - 1000

    await useCase.getSession(account.id)

    expect(microsoft.refresh).toHaveBeenCalledWith('refresh-1')
    expect(minecraft.login).toHaveBeenLastCalledWith('ms-2')
    expect(vault.data.accounts[0]?.microsoftRefreshToken).toBe('refresh-2')
  })

  it('should refuse a session for stored accounts that are not verified Microsoft accounts', async () => {
    const legacy = { id: 'offline-x', type: 'offline', username: 'Alex', uuid: 'x', ownsGame: false } as unknown as AccountVaultData['accounts'][number]['account']
    const { useCase } = setup({ initial: { accounts: [{ account: legacy }], activeAccountId: 'offline-x' } })

    const error = await useCase.getSession('offline-x').catch(e => e)

    expect(error).toBeInstanceOf(AccountError)
    expect(error.code).toBe('not-verified')
  })

  it('should pick another account as active when the active one is removed', async () => {
    const { useCase, vault, minecraft } = setup()
    const first = await useCase.loginMicrosoft()
    vi.mocked(minecraft.login).mockResolvedValue({ accessToken: 'mc-2', expiresAt: Date.now() + 86_400_000, profile: { id: 'uuid2', name: 'Alex' } })
    const second = await useCase.loginMicrosoft()

    await useCase.remove(second.id)

    expect(vault.data.activeAccountId).toBe(first.id)
    expect(vault.data.accounts).toHaveLength(1)
  })
})
