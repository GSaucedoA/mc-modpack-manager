import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { CurseForgeModSource } from './CurseForgeModSource'
import type {
  CurseForgeSearchResponse,
  CurseForgeFileResponse,
  CurseForgeFilesResponse,
} from './curseforge-types'

vi.mock('axios')
const mockedAxios = vi.mocked(axios, true)

function makeFile(fileId: number, modId: number) {
  return {
    id: fileId,
    modId,
    fileName: `mod-${fileId}.jar`,
    fileDate: '2024-01-01T00:00:00Z',
    fileLength: 4096,
    downloadUrl: `https://edge.forgecdn.net/files/${fileId}/mod.jar`,
    hashes: [
      { value: 'sha1value', algo: 1 as const },
      { value: 'md5value', algo: 2 as const },
    ],
    dependencies: [],
    gameVersions: ['1.21.1', 'NeoForge'],
    isAvailable: true,
  }
}

function makeSearchResponse(): CurseForgeSearchResponse {
  return {
    data: [
      {
        id: 394468,
        name: 'Sodium',
        summary: 'A rendering engine replacement',
        logo: { url: 'https://media.forgecdn.net/sodium.png', thumbnailUrl: 'https://media.forgecdn.net/sodium-thumb.png' },
        latestFilesIndexes: [],
      },
    ],
    pagination: { index: 0, pageSize: 20, resultCount: 1, totalCount: 1 },
  }
}

describe('CurseForgeModSource', () => {
  let source: CurseForgeModSource
  let mockGet: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mockGet = vi.fn()
    mockedAxios.create = vi.fn().mockReturnValue({ get: mockGet })
    source = new CurseForgeModSource('test-api-key')
  })

  describe('search()', () => {
    it('retorna resultados mapeados desde la API', async () => {
      mockGet.mockResolvedValue({ data: makeSearchResponse() })

      const results = await source.search('sodium', '1.21.1', 'neoforge')

      expect(results).toHaveLength(1)
      expect(results[0]).toMatchObject({
        sourceId: '394468',
        name: 'Sodium',
        description: 'A rendering engine replacement',
        iconUrl: 'https://media.forgecdn.net/sodium-thumb.png',
        versions: [],
      })
    })

    it('omite iconUrl si el mod no tiene logo', async () => {
      mockGet.mockResolvedValue({
        data: {
          data: [{ id: 1, name: 'Mod', summary: 'Desc', logo: null, latestFilesIndexes: [] }],
          pagination: { index: 0, pageSize: 20, resultCount: 1, totalCount: 1 },
        },
      })

      const results = await source.search('mod', '1.21.1', 'neoforge')
      expect('iconUrl' in (results[0] ?? {})).toBe(false)
    })
  })

  describe('resolve()', () => {
    it('mapea correctamente los campos de ModVersion', async () => {
      const fileData: CurseForgeFileResponse = { data: makeFile(4505697, 394468) }
      // axios retorna { data: ... }; la API retorna CurseForgeFileResponse = { data: CurseForgeFile }
      // Por tanto el mock debe devolver { data: CurseForgeFileResponse }
      mockGet.mockResolvedValue({ data: fileData })

      const version = await source.resolve('394468', '4505697')

      expect(version.versionId).toBe('4505697')
      expect(version.name).toBe('mod-4505697.jar')
      expect(version.fileSize).toBe(4096)
      expect(version.downloadUrl).toContain('4505697')
      expect(version.manualDownloadPage).toBeUndefined()
    })

    it('usa el SHA1 y nunca el MD5 (algo=2) como hash', async () => {
      mockGet.mockResolvedValue({ data: { data: makeFile(100, 200) } })

      const version = await source.resolve('200', '100')
      expect(version.sha256).toBe('sha1value')
    })

    it('apunta a la página del archivo si el autor no permite descargas por API', async () => {
      const file = { ...makeFile(100, 200), downloadUrl: null }
      mockGet
        .mockResolvedValueOnce({ data: { data: file } })
        .mockResolvedValueOnce({ data: { data: { id: 200, links: { websiteUrl: 'https://www.curseforge.com/minecraft/mc-mods/optifine/' } } } })

      const version = await source.resolve('200', '100')

      expect(version.downloadUrl).toBe('')
      expect(version.manualDownloadPage).toBe('https://www.curseforge.com/minecraft/mc-mods/optifine/files/100')
      expect(mockGet).toHaveBeenLastCalledWith('/mods/200')
    })

    it('mapea dependencias required (relationType=3) y optional (relationType=2)', async () => {
      const file = {
        ...makeFile(100, 200),
        dependencies: [
          { modId: 300, relationType: 3 },
          { modId: 400, relationType: 2 },
          { modId: 500, relationType: 1 }, // embedded — se ignora
        ],
      }
      mockGet.mockResolvedValue({ data: { data: file } })

      const version = await source.resolve('200', '100')

      expect(version.dependencies).toHaveLength(2)
      expect(version.dependencies[0]).toEqual({ sourceId: '300', type: 'required' })
      expect(version.dependencies[1]).toEqual({ sourceId: '400', type: 'optional' })
    })
  })

  describe('getLatestVersionForProject()', () => {
    it('retorna null cuando la API no retorna archivos', async () => {
      const emptyResp: CurseForgeFilesResponse = { data: [] }
      mockGet.mockResolvedValue({ data: emptyResp })

      const result = await source.getLatestVersionForProject('394468', '1.21.1', 'neoforge')
      expect(result).toBeNull()
    })

    it('retorna el ModVersion del primer archivo compatible', async () => {
      const file = makeFile(9999, 394468)
      // Primera llamada: lista de archivos; segunda: resolve del archivo
      mockGet
        .mockResolvedValueOnce({ data: { data: [file] } })
        .mockResolvedValueOnce({ data: { data: file } })

      const result = await source.getLatestVersionForProject('394468', '1.21.1', 'neoforge')
      expect(result?.versionId).toBe('9999')
    })
  })
})
