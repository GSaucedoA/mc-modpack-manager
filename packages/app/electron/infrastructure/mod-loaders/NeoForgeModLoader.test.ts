import { describe, it, expect, vi } from 'vitest'
import axios from 'axios'
import { existsSync } from 'fs'
import { join } from 'path'
import { installNeoForged } from '@xmcl/installer'
import { NeoForgeModLoader } from './NeoForgeModLoader'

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
      {}
    )
    expect(onProgress).toHaveBeenCalledWith(100)
  })

  it('should check if jar and json exists in isInstalled()', async () => {
    const version = {
      id: 'neoforge-21.1.0',
      loaderVersion: '21.1.0',
      gameVersion: '1.21.1',
      stable: true,
    }
    vi.mocked(existsSync).mockReturnValue(true)

    const installed = await loader.isInstalled(version, '/instance')

    expect(installed).toBe(true)
    expect(existsSync).toHaveBeenCalledWith(
      expect.stringContaining(join('versions', '1.21.1-neoforge-21.1.0'))
    )
    expect(existsSync).toHaveBeenCalledWith(
      expect.stringContaining(join('libraries', 'net', 'neoforged', 'neoforge', '21.1.0'))
    )
  })
})
