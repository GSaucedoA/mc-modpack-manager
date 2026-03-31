import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { ModrinthModSource, ModrinthError } from './ModrinthModSource'
import type { ModrinthVersion, ModrinthSearchResponse } from './modrinth-types'

vi.mock('axios')
const mockedAxios = vi.mocked(axios, true)

function makeVersion(id: string, projectId: string): ModrinthVersion {
  return {
    id,
    project_id: projectId,
    name: `Version ${id}`,
    version_number: '1.0.0',
    game_versions: ['1.21.1'],
    loaders: ['neoforge'],
    date_published: '2024-01-01T00:00:00Z',
    files: [
      {
        url: `https://cdn.modrinth.com/data/${projectId}/versions/${id}/mod.jar`,
        filename: 'mod.jar',
        primary: true,
        size: 2048,
        hashes: { sha512: 'abc512', sha1: 'abc1' },
      },
    ],
    dependencies: [],
  }
}

function makeSearchResponse(): ModrinthSearchResponse {
  return {
    hits: [
      {
        project_id: 'AANobbMI',
        slug: 'sodium',
        title: 'Sodium',
        description: 'A rendering engine replacement',
        icon_url: 'https://cdn.modrinth.com/sodium.png',
        categories: ['optimization'],
        latest_version: 'v0.6.0',
        downloads: 10000,
      },
    ],
    total_hits: 1,
    offset: 0,
    limit: 20,
  }
}

describe('ModrinthModSource', () => {
  let source: ModrinthModSource
  let mockGet: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mockGet = vi.fn()
    mockedAxios.create = vi.fn().mockReturnValue({ get: mockGet })
    source = new ModrinthModSource()
  })

  describe('search()', () => {
    it('retorna resultados mapeados correctamente', async () => {
      mockGet.mockResolvedValue({ data: makeSearchResponse() })

      const results = await source.search('sodium', '1.21.1', 'neoforge')

      expect(results).toHaveLength(1)
      expect(results[0]).toMatchObject({
        sourceId: 'AANobbMI',
        name: 'Sodium',
        description: 'A rendering engine replacement',
        iconUrl: 'https://cdn.modrinth.com/sodium.png',
        versions: [],
      })
    })

    it('omite iconUrl si el hit no tiene icon_url', async () => {
      mockGet.mockResolvedValue({
        data: {
          hits: [{
            project_id: 'abc',
            slug: 'mod',
            title: 'Mod',
            description: 'Desc',
            icon_url: null,
            categories: [],
            latest_version: '1.0',
            downloads: 0,
          }],
          total_hits: 1,
          offset: 0,
          limit: 20,
        },
      })

      const results = await source.search('mod', '1.21.1', 'neoforge')
      expect('iconUrl' in (results[0] ?? {})).toBe(false)
    })
  })

  describe('resolve()', () => {
    it('mapea correctamente los campos de ModVersion', async () => {
      mockGet.mockResolvedValue({ data: makeVersion('v1', 'proj-a') })

      const version = await source.resolve('proj-a', 'v1')

      expect(version.versionId).toBe('v1')
      expect(version.name).toBe('Version v1')
      expect(version.sha256).toBe('abc1') // SHA1 de Modrinth
      expect(version.fileSize).toBe(2048)
      expect(version.dependencies).toEqual([])
    })

    it('lanza ModrinthError si no hay archivos', async () => {
      mockGet.mockResolvedValue({
        data: { ...makeVersion('v1', 'proj'), files: [] },
      })

      await expect(source.resolve('proj', 'v1')).rejects.toThrow(ModrinthError)
    })

    it('mapea dependencias required y optional', async () => {
      const versionData: ModrinthVersion = {
        ...makeVersion('v1', 'proj'),
        dependencies: [
          { project_id: 'dep-a', version_id: null, dependency_type: 'required' as const },
          { project_id: 'dep-b', version_id: null, dependency_type: 'optional' as const },
          { project_id: 'dep-c', version_id: null, dependency_type: 'incompatible' as const },
        ],
      }
      mockGet.mockResolvedValue({ data: versionData })

      const version = await source.resolve('proj', 'v1')

      expect(version.dependencies).toHaveLength(2)
      expect(version.dependencies[0]).toEqual({ sourceId: 'dep-a', type: 'required' })
      expect(version.dependencies[1]).toEqual({ sourceId: 'dep-b', type: 'optional' })
    })
  })

  describe('getLatestVersionForProject()', () => {
    it('retorna null cuando la API no retorna versiones', async () => {
      mockGet.mockResolvedValue({ data: [] })

      const result = await source.getLatestVersionForProject('proj', '1.21.1', 'neoforge')
      expect(result).toBeNull()
    })

    it('retorna el ModVersion de la primera versión compatible', async () => {
      const v = makeVersion('latest-v', 'proj')
      mockGet
        .mockResolvedValueOnce({ data: [v] }) // /project/{id}/version
        .mockResolvedValueOnce({ data: v })    // /version/{id}

      const result = await source.getLatestVersionForProject('proj', '1.21.1', 'neoforge')
      expect(result?.versionId).toBe('latest-v')
    })
  })
})
