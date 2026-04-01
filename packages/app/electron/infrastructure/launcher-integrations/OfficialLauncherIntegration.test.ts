import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { existsSync } from 'fs'
import { readFile, writeFile } from 'fs/promises'
import { OfficialLauncherIntegration } from './OfficialLauncherIntegration'

vi.mock('fs', () => ({
  existsSync: vi.fn(),
}))

vi.mock('fs/promises', () => ({
  readFile: vi.fn(),
  writeFile: vi.fn(),
}))

const mockExistsSync = vi.mocked(existsSync)
const mockReadFile = vi.mocked(readFile)
const mockWriteFile = vi.mocked(writeFile)

const FAKE_PROFILES_JSON = JSON.stringify({
  profiles: {
    'abc123': {
      name: 'Mi Modpack',
      type: 'custom',
      gameDir: '/instance/mi-modpack',
      lastVersionId: '1.21.1-neoforge-21.1.0',
      created: '2024-01-01T00:00:00.000Z',
      lastUsed: '2024-01-02T00:00:00.000Z',
    },
    'vanilla': {
      name: 'latest-release',
      type: 'latest-release',
      lastVersionId: '1.21.1',
      created: '2024-01-01T00:00:00.000Z',
      lastUsed: '2024-01-01T00:00:00.000Z',
    },
  },
})

describe('OfficialLauncherIntegration', () => {
  let launcher: OfficialLauncherIntegration

  beforeEach(() => {
    launcher = new OfficialLauncherIntegration()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('detect()', () => {
    it('retorna la ruta si el directorio .minecraft existe', async () => {
      mockExistsSync.mockImplementation(p => String(p).includes('.minecraft') || String(p).includes('SKlauncher'))
      const result = await launcher.detect()
      expect(result).not.toBeNull()
      expect(result).toContain('.minecraft')
    })

    it('retorna null si el directorio no existe', async () => {
      mockExistsSync.mockReturnValue(false)
      const result = await launcher.detect()
      expect(result).toBeNull()
    })
  })

  describe('listProfiles()', () => {
    it('retorna solo perfiles de tipo custom', async () => {
      mockExistsSync.mockReturnValue(true)
      mockReadFile.mockResolvedValue(FAKE_PROFILES_JSON as unknown as Awaited<ReturnType<typeof readFile>>)

      const profiles = await launcher.listProfiles()

      expect(profiles).toHaveLength(1)
      expect(profiles[0]).toMatchObject({
        id: 'abc123',
        name: 'Mi Modpack',
        instancePath: '/instance/mi-modpack',
        gameVersion: '1.21.1',
        loaderVersion: '21.1.0',
      })
    })

    it('retorna array vacío si el launcher no está instalado', async () => {
      mockExistsSync.mockReturnValue(false)
      const profiles = await launcher.listProfiles()
      expect(profiles).toHaveLength(0)
    })

    it('retorna array vacío si el JSON está corrupto', async () => {
      mockExistsSync.mockReturnValue(true)
      mockReadFile.mockResolvedValue('{ corrupted json' as unknown as Awaited<ReturnType<typeof readFile>>)

      const profiles = await launcher.listProfiles()
      expect(profiles).toHaveLength(0)
    })
  })

  describe('createOrUpdateProfile()', () => {
    it('escribe el perfil en launcher_profiles.json', async () => {
      mockExistsSync.mockReturnValue(true)
      mockReadFile.mockResolvedValue(JSON.stringify({ profiles: {} }) as unknown as Awaited<ReturnType<typeof readFile>>)
      mockWriteFile.mockResolvedValue(undefined)

      await launcher.createOrUpdateProfile({
        id: 'mcmm-test',
        name: 'Test Pack',
        instancePath: '/instance/test',
        gameVersion: '1.21.1',
        loaderVersion: '21.1.0',
      })

      expect(mockWriteFile).toHaveBeenCalledOnce()
      const writtenContent = JSON.parse(String(mockWriteFile.mock.calls[0]?.[1]))
      expect(writtenContent.profiles['mcmm-test']).toMatchObject({
        name: 'Test Pack',
        type: 'custom',
        gameDir: '/instance/test',
        lastVersionId: '1.21.1-neoforge-21.1.0',
      })
    })

    it('lanza si el launcher no está instalado', async () => {
      mockExistsSync.mockReturnValue(false)

      await expect(
        launcher.createOrUpdateProfile({
          id: 'x',
          name: 'X',
          instancePath: '/',
          gameVersion: '1.21.1',
          loaderVersion: '',
        }),
      ).rejects.toThrow('Launcher oficial no encontrado')
    })
  })
})
