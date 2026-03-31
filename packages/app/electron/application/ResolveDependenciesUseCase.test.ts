import { describe, it, expect, vi } from 'vitest'
import { ResolveDependenciesUseCase } from './ResolveDependenciesUseCase'
import type { VersionResolverPort } from './ResolveDependenciesUseCase'
import type { ModVersion } from '@mc-modpack-manager/shared'

function makeVersion(versionId: string, deps: ModVersion['dependencies'] = []): ModVersion {
  return {
    versionId,
    name: `mod-${versionId}.jar`,
    gameVersions: ['1.21.1'],
    loaders: ['neoforge'],
    downloadUrl: `https://cdn.example.com/${versionId}.jar`,
    sha256: 'abc123',
    fileSize: 1024,
    dependencies: deps,
  }
}

function makeResolver(id: string, versions: Record<string, ModVersion>): VersionResolverPort {
  return {
    id,
    resolve: vi.fn(async (_sourceId: string, versionId: string) => {
      const v = versions[versionId]
      if (!v) throw new Error(`Version ${versionId} not found`)
      return v
    }),
    getLatestVersionForProject: vi.fn(async (projectId: string) => {
      // Devuelve la primera versión cuyo versionId comienza con projectId
      const entry = Object.entries(versions).find(([k]) => k.startsWith(projectId))
      return entry ? entry[1] : null
    }),
  }
}

describe('ResolveDependenciesUseCase', () => {
  it('resuelve mods sin dependencias', async () => {
    const v1 = makeVersion('v1')
    const resolver = makeResolver('modrinth', { v1 })
    const useCase = new ResolveDependenciesUseCase(new Map([['modrinth', resolver]]))

    const result = await useCase.execute({
      mods: [{ source: 'modrinth', sourceId: 'mod-a', versionId: 'v1' }],
      gameVersion: '1.21.1',
      loader: 'neoforge',
    })

    expect(result.resolved.size).toBe(1)
    expect(result.unresolved).toHaveLength(0)
  })

  it('resuelve dependencias transitivas required', async () => {
    const vDep = makeVersion('vDep')
    const vMain = makeVersion('vMain', [{ sourceId: 'dep-proj', type: 'required' }])

    const resolver: VersionResolverPort = {
      id: 'modrinth',
      resolve: vi.fn(async (_sourceId: string, versionId: string) => {
        if (versionId === 'vMain') return vMain
        if (versionId === 'vDep') return vDep
        throw new Error(`Unknown version ${versionId}`)
      }),
      getLatestVersionForProject: vi.fn().mockResolvedValue(vDep),
    }

    const useCase = new ResolveDependenciesUseCase(new Map([['modrinth', resolver]]))

    const result = await useCase.execute({
      mods: [{ source: 'modrinth', sourceId: 'main-proj', versionId: 'vMain' }],
      gameVersion: '1.21.1',
      loader: 'neoforge',
    })

    expect(result.resolved.size).toBe(2)
    expect(result.unresolved).toHaveLength(0)
  })

  it('no resuelve dependencias optional', async () => {
    const vOpt = makeVersion('vOpt')
    const vMain = makeVersion('vMain', [{ sourceId: 'opt-proj', type: 'optional' }])
    const resolver = makeResolver('modrinth', { vMain, vOpt })

    const useCase = new ResolveDependenciesUseCase(new Map([['modrinth', resolver]]))

    const result = await useCase.execute({
      mods: [{ source: 'modrinth', sourceId: 'main-proj', versionId: 'vMain' }],
      gameVersion: '1.21.1',
      loader: 'neoforge',
    })

    // Solo el mod principal; la dep optional no se encola
    expect(result.resolved.size).toBe(1)
    expect(resolver.getLatestVersionForProject).not.toHaveBeenCalled()
  })

  it('no resuelve el mismo mod dos veces (deduplicación)', async () => {
    const v1 = makeVersion('v1')
    const resolver = makeResolver('modrinth', { v1 })
    const useCase = new ResolveDependenciesUseCase(new Map([['modrinth', resolver]]))

    const result = await useCase.execute({
      mods: [
        { source: 'modrinth', sourceId: 'mod-a', versionId: 'v1' },
        { source: 'modrinth', sourceId: 'mod-a', versionId: 'v1' },
      ],
      gameVersion: '1.21.1',
      loader: 'neoforge',
    })

    expect(result.resolved.size).toBe(1)
    expect(resolver.resolve).toHaveBeenCalledOnce()
  })

  it('agrega a unresolved cuando falla el resolver', async () => {
    const resolver: VersionResolverPort = {
      id: 'modrinth',
      resolve: vi.fn().mockRejectedValue(new Error('API error')),
      getLatestVersionForProject: vi.fn().mockResolvedValue(null),
    }

    const useCase = new ResolveDependenciesUseCase(new Map([['modrinth', resolver]]))

    const result = await useCase.execute({
      mods: [{ source: 'modrinth', sourceId: 'broken-mod', versionId: 'v1' }],
      gameVersion: '1.21.1',
      loader: 'neoforge',
    })

    expect(result.resolved.size).toBe(0)
    expect(result.unresolved).toContain('modrinth:broken-mod')
  })

  it('agrega a unresolved cuando no hay resolver para la fuente', async () => {
    const useCase = new ResolveDependenciesUseCase(new Map())

    const result = await useCase.execute({
      mods: [{ source: 'unknown-source', sourceId: 'some-mod', versionId: 'v1' }],
      gameVersion: '1.21.1',
      loader: 'neoforge',
    })

    expect(result.resolved.size).toBe(0)
    expect(result.unresolved).toContain('unknown-source:some-mod')
  })

  it('agrega a unresolved cuando getLatestVersionForProject retorna null', async () => {
    const vMain = makeVersion('vMain', [{ sourceId: 'dep-proj', type: 'required' }])
    const resolver: VersionResolverPort = {
      id: 'modrinth',
      resolve: vi.fn().mockResolvedValue(vMain),
      getLatestVersionForProject: vi.fn().mockResolvedValue(null),
    }

    const useCase = new ResolveDependenciesUseCase(new Map([['modrinth', resolver]]))

    const result = await useCase.execute({
      mods: [{ source: 'modrinth', sourceId: 'main-proj', versionId: 'vMain' }],
      gameVersion: '1.21.1',
      loader: 'neoforge',
    })

    expect(result.resolved.size).toBe(1) // El mod principal sí se resuelve
    expect(result.unresolved).toContain('modrinth:dep-proj')
  })
})
