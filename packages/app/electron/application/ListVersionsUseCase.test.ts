import { describe, it, expect, vi } from 'vitest'
import type { ModLoader } from '@mc-modpack-manager/shared'
import { ListVersionsUseCase, UnknownLoaderError, VANILLA_LOADER, type GameVersionSourcePort } from './ListVersionsUseCase'

const source: GameVersionSourcePort = {
  list: vi.fn().mockResolvedValue([
    { id: '25w45a', type: 'snapshot', releaseTime: '2025-11-05' },
    { id: '1.21.4', type: 'release', releaseTime: '2024-12-03' },
    { id: '1.21.1', type: 'release', releaseTime: '2024-08-08' },
    { id: '1.20.1', type: 'release', releaseTime: '2023-06-12' },
    { id: 'b1.7.3', type: 'old', releaseTime: '2011-07-08' },
  ]),
}

const neoforge: ModLoader = {
  id: 'neoforge',
  displayName: 'NeoForge',
  listVersions: vi.fn().mockResolvedValue([{ id: 'neoforge-21.1.77', loaderVersion: '21.1.77', gameVersion: '1.21.1', stable: true }]),
  listSupportedGameVersions: vi.fn().mockResolvedValue(['1.21.4', '1.21.1']),
  install: vi.fn(),
  isInstalled: vi.fn(),
  getVersionId: vi.fn(),
}

const useCase = new ListVersionsUseCase(source, [neoforge])

describe('ListVersionsUseCase', () => {
  it('should offer vanilla plus every registered loader', () => {
    expect(useCase.listLoaders().map(l => l.id)).toEqual(['vanilla', 'neoforge'])
  })

  it('should list only releases for vanilla unless snapshots are requested', async () => {
    const releases = await useCase.listGameVersions({ loaderId: VANILLA_LOADER.id, includeSnapshots: false })
    const withSnapshots = await useCase.listGameVersions({ loaderId: VANILLA_LOADER.id, includeSnapshots: true })

    expect(releases.map(v => v.id)).toEqual(['1.21.4', '1.21.1', '1.20.1'])
    expect(withSnapshots.map(v => v.id)).toEqual(['25w45a', '1.21.4', '1.21.1', '1.20.1'])
  })

  it('should hide Minecraft versions the loader does not support', async () => {
    const versions = await useCase.listGameVersions({ loaderId: 'neoforge', includeSnapshots: true })

    expect(versions.map(v => v.id)).toEqual(['1.21.4', '1.21.1'])
  })

  it('should list loader versions for a Minecraft version', async () => {
    const versions = await useCase.listLoaderVersions('neoforge', '1.21.1')

    expect(neoforge.listVersions).toHaveBeenCalledWith('1.21.1')
    expect(versions[0]?.loaderVersion).toBe('21.1.77')
  })

  it('should have no loader versions for vanilla', async () => {
    expect(await useCase.listLoaderVersions('vanilla', '1.21.1')).toEqual([])
  })

  it('should reject unknown loaders', async () => {
    await expect(useCase.listGameVersions({ loaderId: 'fabric', includeSnapshots: false }))
      .rejects.toBeInstanceOf(UnknownLoaderError)
  })
})
