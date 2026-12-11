import { describe, it, expect, vi } from 'vitest'
import { EventEmitter } from 'events'
import { PassThrough } from 'stream'
import { DEFAULT_EXTRA_JVM_ARGS, launch } from '@xmcl/core'
import { DEFAULT_LAUNCH_SETTINGS, type LaunchRequest } from '@mc-modpack-manager/shared'
import { XmclGameLauncher, LAUNCHER_NAME } from './XmclGameLauncher'

vi.mock('@xmcl/core', () => ({
  DEFAULT_EXTRA_JVM_ARGS: ['-XX:+UseG1GC'],
  launch: vi.fn(),
}))

function request(overrides: Partial<LaunchRequest> = {}): LaunchRequest {
  return {
    instancePath: '/instances/smp',
    versionId: 'neoforge-21.1.77',
    javaPath: '/java/bin/java',
    settings: { ...DEFAULT_LAUNCH_SETTINGS, jvmArgs: ['-Dfoo=bar'] },
    session: {
      account: { id: 'a1', type: 'microsoft', username: 'Steve', uuid: 'abc', ownsGame: true },
      accessToken: 'token',
      expiresAt: 0,
    },
    ...overrides,
  }
}

describe('XmclGameLauncher', () => {
  const launcher = new XmclGameLauncher('/mc-root')

  it('should separate the instance folder from the shared resources folder', () => {
    const options = launcher.buildOptions(request())

    expect(options.gamePath).toBe('/instances/smp')
    expect(options.resourcePath).toBe('/mc-root')
    expect(options.version).toBe('neoforge-21.1.77')
  })

  it('should map memory, profile and launcher branding', () => {
    const options = launcher.buildOptions(request())

    expect(options.minMemory).toBe(DEFAULT_LAUNCH_SETTINGS.minMemoryMb)
    expect(options.maxMemory).toBe(DEFAULT_LAUNCH_SETTINGS.maxMemoryMb)
    expect(options.gameProfile).toEqual({ name: 'Steve', id: 'abc' })
    expect(options.accessToken).toBe('token')
    expect(options.launcherName).toBe(LAUNCHER_NAME)
  })

  it('should keep the recommended JVM args when custom ones are added', () => {
    const options = launcher.buildOptions(request())

    expect(options.extraJVMArgs).toEqual([...DEFAULT_EXTRA_JVM_ARGS, '-Dfoo=bar'])
  })

  it('should only join a server directly when asked', () => {
    expect(launcher.buildOptions(request()).quickPlayMultiplayer).toBeUndefined()
    expect(launcher.buildOptions(request({ quickPlayServer: 'play.example.net' })).quickPlayMultiplayer)
      .toBe('play.example.net')
  })

  it('should forward game output lines and the exit code', async () => {
    const child = Object.assign(new EventEmitter(), {
      pid: 42,
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      unref: vi.fn(),
    })
    vi.mocked(launch).mockResolvedValue(child as never)

    const game = await launcher.launch(request())
    const lines: string[] = []
    const exitCodes: Array<number | null> = []
    game.onLog(line => lines.push(line))
    game.onExit(code => exitCodes.push(code))

    child.stdout.write('[main/INFO] Loading\n')
    child.stderr.write('[main/ERROR] Boom\n')
    await new Promise(resolve => setImmediate(resolve))
    child.emit('exit', 1)

    expect(game.pid).toBe(42)
    expect(lines).toEqual(['[main/INFO] Loading', '[main/ERROR] Boom'])
    expect(exitCodes).toEqual([1])
  })

  it('should detach the game process so it survives closing the app', async () => {
    const child = Object.assign(new EventEmitter(), { pid: 1, stdout: null, stderr: null, unref: vi.fn() })
    vi.mocked(launch).mockResolvedValue(child as never)

    await launcher.launch(request({ detached: true }))

    expect(child.unref).toHaveBeenCalled()
    expect(vi.mocked(launch).mock.calls.at(-1)?.[0].extraExecOption).toEqual({ detached: true })
  })
})
