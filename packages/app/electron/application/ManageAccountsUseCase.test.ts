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
    data: { accounts: [], activeAccountId: null, offlineUnlocked: false, ...initial } as AccountVaultData,
    read: async () => structuredClone(vault.data),
    write: async (data: AccountVaultData) => { vault.data = structuredClone(data) },
  }
  return vault
}

function setup(options: { initial?: Partial<AccountVaultData>; devOffline?: boolean } = {}) {
  const vault = memoryVault(options.initial)
  const microsoft: MicrosoftAuthPort = {
    login: vi.fn().mockResolvedValue({ accessToken: 'ms-1', refreshToken: 'refresh-1' }),
    refresh: vi.fn().mockResolvedValue({ accessToken: 'ms-2', refreshToken: 'refresh-2' }),
  }
  const minecraft: MinecraftAuthPort = {
    login: vi.fn().mockResolvedValue({ accessToken: 'mc-token', expiresAt: Date.now() + 86_400_000, profile: { id: 'uuid1', name: 'Steve' } }),
  }
  const useCase = new ManageAccountsUseCase(vault, microsoft, minecraft, options.devOffline ?? false)
  return { useCase, vault, microsoft, minecraft }
}

describe('ManageAccountsUseCase', () => {
  beforeEach(() => vi.clearAllMocks())

  it('should keep offline mode locked until a Microsoft account with the game signs in', async () => {
    const { useCase } = setup()

    const error = await useCase.addOffline('Steve').catch(e => e)

    expect(error).toBeInstanceOf(AccountError)
    expect(error.code).toBe('offline-locked')
    expect((await useCase.overview()).offlineUnlocked).toBe(false)
  })

  it('should save the Microsoft account, make it active and unlock offline mode', async () => {
    const { useCase, vault } = setup()

    const account = await useCase.loginMicrosoft()

    expect(account).toMatchObject({ id: 'microsoft-uuid1', type: 'microsoft', username: 'Steve', ownsGame: true })
    expect(vault.data.activeAccountId).toBe('microsoft-uuid1')
    expect(vault.data.offlineUnlocked).toBe(true)
    expect(vault.data.accounts[0]?.microsoftRefreshToken).toBe('refresh-1')
    await expect(useCase.addOffline('Alex_2')).resolves.toMatchObject({ type: 'offline', username: 'Alex_2' })
  })

  it('should allow offline accounts without a purchase only in development', async () => {
    const { useCase } = setup({ devOffline: true })

    await expect(useCase.addOffline('Dev')).resolves.toMatchObject({ type: 'offline' })
  })

  it('should reject invalid Minecraft usernames', async () => {
    const { useCase } = setup({ initial: { offlineUnlocked: true } })

    await expect(useCase.addOffline('no spaces!')).rejects.toMatchObject({ code: 'invalid-username' })
  })

  it('should reuse a valid Minecraft token without contacting Microsoft', async () => {
    const { useCase, microsoft } = setup()
    const account = await useCase.loginMicrosoft()

    const session = await useCase.getSession(account.id)

    expect(session.accessToken).toBe('mc-token')
    expect(microsoft.refresh).not.toHaveBeenCalled()
  })

  it('should refresh an expired session and store the new refresh token', async () => {
    const { useCase, vault, microsoft, minecraft } = setup()
    const account = await useCase.loginMicrosoft()
    vault.data.accounts[0]!.minecraftExpiresAt = Date.now() - 1000

    await useCase.getSession(account.id)

    expect(microsoft.refresh).toHaveBeenCalledWith('refresh-1')
    expect(minecraft.login).toHaveBeenLastCalledWith('ms-2')
    expect(vault.data.accounts[0]?.microsoftRefreshToken).toBe('refresh-2')
  })

  it('should give offline sessions a dummy token', async () => {
    const { useCase } = setup({ initial: { offlineUnlocked: true } })
    const account = await useCase.addOffline('Alex')

    const session = await useCase.getSession(account.id)

    expect(session.accessToken).toBe('0')
    expect(session.account.ownsGame).toBe(false)
  })

  it('should pick another account as active when the active one is removed', async () => {
    const { useCase, vault } = setup()
    const microsoftAccount = await useCase.loginMicrosoft()
    const offline = await useCase.addOffline('Alex')

    await useCase.remove(offline.id)

    expect(vault.data.activeAccountId).toBe(microsoftAccount.id)
    expect(vault.data.accounts).toHaveLength(1)
  })
})
