import { describe, it, expect, vi } from 'vitest'
import axios from 'axios'
import { existsSync } from 'fs'
import { join } from 'path'
import { installNeoForged } from '@xmcl/installer'
import { NeoForgeModLoader, neoForgeToGameVersion } from './NeoForgeModLoader'

describe('neoForgeToGameVersion', () => {
  it.each([
    ['21.1.77', '1.21.1'],
    ['21.0.3-beta', '1.21'],
    ['20.2.3-beta', '1.20.2'],
    ['26.1.0.2', '26.1'],
    ['26.1.1.4', '26.1.1'],
    ['0.25w14craftmine.3-beta', null],
  ])('%s → %s', (neoForge, game) => {
    expect(neoForgeToGameVersion(neoForge)).toBe(game)
  })
})

vi.mock('axios')
vi.mock('fs')
vi.mock('@xmcl/installer')

describe('NeoForgeModLoader', () => {
  const loader = new NeoForgeModLoader()

  it('should list versions compatible with game version', async () => {
    const mockXml = `
      <metadata>
        <versioning>
          <versions>
            <version>20.1.1</version>
            <version>21.1.0</version>
            <version>21.1.1</version>
            <version>21.1.2</version>
            <version>22.0.1</version>
          </versions>
        </versioning>
      </metadata>
    `
    vi.mocked(axios.get).mockResolvedValueOnce({ data: mockXml })

    const versions = await loader.listVersions('1.21.1')

    expect(versions).toHaveLength(3)
    expect(versions[0]?.loaderVersion).toBe('21.1.2')
    expect(versions[2]?.loaderVersion).toBe('21.1.0')
    expect(versions[0]?.id).toBe('neoforge-21.1.2')
    expect(versions[0]?.gameVersion).toBe('1.21.1')
  })

  it('should not mix builds of other 1.21.x versions and flag betas', async () => {
    const mockXml = ['21.0.3-beta', '21.0.10', '21.1.5', '21.4.1-beta', '21.4.2']
      .map(v => `<version>${v}</version>`).join('')
    vi.mocked(axios.get).mockResolvedValueOnce({ data: mockXml })

    const versions = await loader.listVersions('1.21.4')

    expect(versions.map(v => v.loaderVersion)).toEqual(['21.4.2', '21.4.1-beta'])
    expect(versions.map(v => v.stable)).toEqual([true, false])
  })

  it('should list the Minecraft versions that have NeoForge builds, newest first', async () => {
    const mockXml = ['0.25w14craftmine.3-beta', '20.2.3-beta', '20.4.80', '21.0.10', '21.1.5', '21.1.6', '26.1.0.2']
      .map(v => `<version>${v}</version>`).join('')
    vi.mocked(axios.get).mockResolvedValueOnce({ data: mockXml })

    const gameVersions = await loader.listSupportedGameVersions()

    expect(gameVersions).toEqual(['26.1', '1.21.1', '1.21', '1.20.4', '1.20.2'])
  })

  it('should return empty list if axios fails', async () => {
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('Network error'))
    const versions = await loader.listVersions('1.21.1')
    expect(versions).toEqual([])
  })

  it('should call installNeoForged on install()', async () => {
    const version = {
      id: 'neoforge-21.1.0',
      loaderVersion: '21.1.0',
      gameVersion: '1.21.1',
      stable: true,
    }
    const onProgress = vi.fn()

    await loader.install(version, '/path/to/instance', onProgress)

    expect(installNeoForged).toHaveBeenCalledWith(
      'neoforge',
      '21.1.0',
      '/path/to/instance',
      expect.not.objectContaining({ java: expect.anything() })
    )
    expect(onProgress).toHaveBeenCalledWith(100)
  })

  it('should pass the java path to the installer processors', async () => {
    const version = { id: 'neoforge-21.1.0', loaderVersion: '21.1.0', gameVersion: '1.21.1', stable: true }

    await loader.install(version, '/root', undefined, { javaPath: '/java/bin/java' })

    expect(installNeoForged).toHaveBeenCalledWith('neoforge', '21.1.0', '/root', expect.objectContaining({ java: '/java/bin/java' }))
  })

  it('should check the installed version json in isInstalled()', async () => {
    const version = {
      id: 'neoforge-21.1.0',
      loaderVersion: '21.1.0',
      gameVersion: '1.21.1',
      stable: true,
    }
    vi.mocked(existsSync).mockReturnValue(true)

    const installed = await loader.isInstalled(version, '/root')

    expect(installed).toBe(true)
    expect(existsSync).toHaveBeenCalledWith(
      join('/root', 'versions', 'neoforge-21.1.0', 'neoforge-21.1.0.json')
    )
  })

  it('should use the installer version id', () => {
    expect(loader.getVersionId({ id: 'x', loaderVersion: '21.1.77', gameVersion: '1.21.1', stable: true }))
      .toBe('neoforge-21.1.77')
  })
})
