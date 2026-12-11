import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  DEFAULT_LAUNCH_SETTINGS,
  type AccountProvider,
  type AccountSession,
  type GameLauncher,
  type GameProcess,
  type ModLoader,
} from '@mc-modpack-manager/shared'
import {
  LaunchGameUseCase,
  LaunchGameError,
  type GameInstallerPort,
  type InstalledPackPort,
  type JavaRuntimePort,
  type LaunchGameParams,
} from './LaunchGameUseCase'

const session: AccountSession = {
  account: { id: 'acc', type: 'microsoft', username: 'Steve', uuid: 'u', ownsGame: true },
  accessToken: 'mc-token',
  expiresAt: 0,
}
const gameProcess: GameProcess = { pid: 1, onExit: vi.fn(), onLog: vi.fn() }

function setup(target = { gameVersion: '1.21.1', loader: { id: 'neoforge', version: '21.1.77' } }) {
  const installedPacks: InstalledPackPort = {
    read: vi.fn().mockResolvedValue({ target, serverAddress: 'play.example.net' }),
  }
  const installer: GameInstallerPort = {
    minecraftRoot: '/root',
    ensureVanilla: vi.fn().mockResolvedValue({ javaComponent: 'java-runtime-delta', javaMajor: 21 }),
    ensureDependencies: vi.fn().mockResolvedValue(undefined),
  }
  const javaRuntime: JavaRuntimePort = { ensure: vi.fn().mockResolvedValue('/rt/bin/javaw.exe') }
  const loader: ModLoader = {
    id: 'neoforge',
    displayName: 'NeoForge',
    listVersions: vi.fn(),
    listSupportedGameVersions: vi.fn(),
    install: vi.fn().mockResolvedValue(undefined),
    isInstalled: vi.fn().mockResolvedValue(false),
    getVersionId: vi.fn().mockReturnValue('neoforge-21.1.77'),
  }
  const accounts: AccountProvider = {
    id: 'microsoft',
    displayName: 'Microsoft',
    login: vi.fn(),
    getSession: vi.fn().mockResolvedValue(session),
    logout: vi.fn(),
  }
  const gameLauncher: GameLauncher = { launch: vi.fn().mockResolvedValue(gameProcess) }
  const useCase = new LaunchGameUseCase(installedPacks, installer, javaRuntime, [loader], accounts, gameLauncher)
  return { useCase, installedPacks, installer, javaRuntime, loader, accounts, gameLauncher }
}

const params: LaunchGameParams = {
  instancePath: '/instances/smp',
  accountId: 'acc',
  settings: DEFAULT_LAUNCH_SETTINGS,
  joinServer: true,
}

describe('LaunchGameUseCase', () => {
  beforeEach(() => vi.clearAllMocks())

  it('should fail with a typed error when the pack was never installed', async () => {
    const { useCase, installedPacks, gameLauncher } = setup()
    vi.mocked(installedPacks.read).mockResolvedValue(null)

    await expect(useCase.execute(params)).rejects.toMatchObject({ code: 'pack-not-installed' })
    expect(gameLauncher.launch).not.toHaveBeenCalled()
  })

  it('should install the Java runtime that the Minecraft version asks for', async () => {
    const { useCase, javaRuntime, gameLauncher } = setup()

    await useCase.execute(params)

    expect(javaRuntime.ensure).toHaveBeenCalledWith('java-runtime-delta')
    expect(vi.mocked(gameLauncher.launch).mock.calls[0]?.[0].javaPath).toBe('/rt/bin/javaw.exe')
  })

  it('should use the system Java when the player chose it', async () => {
    const { useCase, javaRuntime, gameLauncher } = setup()

    await useCase.execute({ ...params, settings: { ...DEFAULT_LAUNCH_SETTINGS, javaMode: 'system', systemJavaPath: '/usr/bin/java' } })

    expect(javaRuntime.ensure).not.toHaveBeenCalled()
    expect(vi.mocked(gameLauncher.launch).mock.calls[0]?.[0].javaPath).toBe('/usr/bin/java')
  })

  it('should install the loader with Java before resolving libraries', async () => {
    const { useCase, loader, installer } = setup()

    await useCase.execute(params)

    expect(loader.install).toHaveBeenCalledWith(
      expect.objectContaining({ loaderVersion: '21.1.77', gameVersion: '1.21.1' }),
      '/root',
      undefined,
      { javaPath: '/rt/bin/javaw.exe' },
    )
    expect(installer.ensureDependencies).toHaveBeenCalledWith('neoforge-21.1.77')
    const installOrder = vi.mocked(loader.install).mock.invocationCallOrder[0]!
    const depsOrder = vi.mocked(installer.ensureDependencies).mock.invocationCallOrder[0]!
    expect(installOrder).toBeLessThan(depsOrder)
  })

  it('should skip installing a loader that is already there', async () => {
    const { useCase, loader } = setup()
    vi.mocked(loader.isInstalled).mockResolvedValue(true)

    await useCase.execute(params)

    expect(loader.install).not.toHaveBeenCalled()
  })

  it('should launch vanilla packs without any loader', async () => {
    const { useCase, loader, gameLauncher } = setup({ gameVersion: '1.21.4', loader: { id: 'vanilla', version: '' } })

    await useCase.execute(params)

    expect(loader.isInstalled).not.toHaveBeenCalled()
    expect(vi.mocked(gameLauncher.launch).mock.calls[0]?.[0].versionId).toBe('1.21.4')
  })

  it('should reject loaders that have no implementation yet', async () => {
    const { useCase } = setup({ gameVersion: '1.21.1', loader: { id: 'fabric', version: '0.16.0' } })

    const error = await useCase.execute(params).catch(e => e)

    expect(error).toBeInstanceOf(LaunchGameError)
    expect(error.code).toBe('loader-unsupported')
  })

  it('should join the pack server only when asked', async () => {
    const { useCase, gameLauncher } = setup()

    await useCase.execute(params)
    await useCase.execute({ ...params, joinServer: false })

    expect(vi.mocked(gameLauncher.launch).mock.calls[0]?.[0].quickPlayServer).toBe('play.example.net')
    expect(vi.mocked(gameLauncher.launch).mock.calls[1]?.[0].quickPlayServer).toBeUndefined()
  })

  it('should report each stage in order', async () => {
    const { useCase } = setup()
    const stages: string[] = []

    await useCase.execute({ ...params, onStage: stage => stages.push(stage) })

    expect(stages).toEqual(['account', 'minecraft', 'java', 'loader', 'libraries', 'launching'])
  })

  it('should not download or launch anything for an account without verified ownership', async () => {
    const { useCase, accounts, installer, gameLauncher } = setup()
    vi.mocked(accounts.getSession).mockResolvedValue({ ...session, account: { ...session.account, ownsGame: false } })

    await expect(useCase.execute(params)).rejects.toMatchObject({ code: 'account-not-verified' })
    expect(installer.ensureVanilla).not.toHaveBeenCalled()
    expect(gameLauncher.launch).not.toHaveBeenCalled()
  })

  it('should not download anything when the session cannot be obtained', async () => {
    const { useCase, accounts, installer } = setup()
    vi.mocked(accounts.getSession).mockRejectedValue(new Error('session-expired'))

    await expect(useCase.execute(params)).rejects.toThrow('session-expired')
    expect(installer.ensureVanilla).not.toHaveBeenCalled()
  })
})
