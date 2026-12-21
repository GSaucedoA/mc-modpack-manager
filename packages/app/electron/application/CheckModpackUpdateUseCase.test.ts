import { describe, it, expect, vi } from 'vitest'
import { CheckModpackUpdateUseCase } from './CheckModpackUpdateUseCase'
import type { GitHubReleasePort } from './CheckModpackUpdateUseCase'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { GitHubRelease } from '../infrastructure/GitHubAdapter'

function makeRelease(tagName: string): GitHubRelease {
  return {
    tagName,
    publishedAt: new Date().toISOString(),
    manifestAssetId: 1,
    manifestAssetUrl: 'https://api.github.com/repos/test/test/releases/assets/1',
  }
}

function makeManifest(packVersion: string, minimumAppVersion = '0.1.0'): ManifestVersion {
  return {
    packVersion,
    packName: 'Test Pack',
    gameVersion: '1.21.1',
    loader: { id: 'neoforge', version: '21.1.0' },
    serverIp: '127.0.0.1:25565',
    changelog: '',
    minimumAppVersion,
    mods: [],
    migrations: [],
  }
}

function makeMockPort(tagName: string, manifest: ManifestVersion): GitHubReleasePort {
  return {
    getLatestRelease: vi.fn().mockResolvedValue(makeRelease(tagName)),
    downloadManifest: vi.fn().mockResolvedValue(manifest),
    repoExists: vi.fn().mockResolvedValue(true),
  }
}

describe('CheckModpackUpdateUseCase', () => {
  it('retorna updateAvailable: false cuando la versión instalada es la última', async () => {
    const port = makeMockPort('v1.0.0', makeManifest('1.0.0'))
    const useCase = new CheckModpackUpdateUseCase(port)

    const result = await useCase.execute({
      owner: 'test',
      repo: 'test',
      currentPackVersion: '1.0.0',
      appVersion: '0.1.0',
    })

    expect(result.updateAvailable).toBe(false)
    expect(result.latestVersion).toBe('1.0.0')
    // No debería descargar el manifest si no hay update
    expect(port.downloadManifest).not.toHaveBeenCalled()
  })

  it('retorna updateAvailable: true cuando hay una versión más nueva', async () => {
    const port = makeMockPort('v1.2.0', makeManifest('1.2.0'))
    const useCase = new CheckModpackUpdateUseCase(port)

    const result = await useCase.execute({
      owner: 'test',
      repo: 'test',
      currentPackVersion: '1.0.0',
      appVersion: '0.1.0',
    })

    expect(result.updateAvailable).toBe(true)
    if (result.updateAvailable) {
      expect(result.latestVersion).toBe('1.2.0')
      expect(result.manifest.packVersion).toBe('1.2.0')
    }
  })

  it('elimina el prefijo "v" del tag al comparar versiones', async () => {
    const port = makeMockPort('v2.0.0', makeManifest('2.0.0'))
    const useCase = new CheckModpackUpdateUseCase(port)

    const result = await useCase.execute({
      owner: 'test',
      repo: 'test',
      currentPackVersion: '1.9.9',
      appVersion: '0.1.0',
    })

    expect(result.updateAvailable).toBe(true)
  })

  it('retorna appUpdateRequired cuando la app está desactualizada', async () => {
    const port = makeMockPort('v2.0.0', makeManifest('2.0.0', '1.0.0'))
    const useCase = new CheckModpackUpdateUseCase(port)

    const result = await useCase.execute({
      owner: 'test',
      repo: 'test',
      currentPackVersion: '1.0.0',
      appVersion: '0.1.0', // Menor que minimumAppVersion: '1.0.0'
    })

    expect(result.updateAvailable).toBe(false)
    expect('appUpdateRequired' in result && result.appUpdateRequired).toBe(true)
    if ('appUpdateRequired' in result) {
      expect(result.minimumAppVersion).toBe('1.0.0')
    }
  })

  it('descarga el manifest solo cuando hay una versión más nueva', async () => {
    const port = makeMockPort('v1.1.0', makeManifest('1.1.0'))
    const useCase = new CheckModpackUpdateUseCase(port)

    await useCase.execute({
      owner: 'test',
      repo: 'test',
      currentPackVersion: '1.1.0', // igual → sin update
      appVersion: '0.1.0',
    })
    expect(port.downloadManifest).not.toHaveBeenCalled()

    await useCase.execute({
      owner: 'test',
      repo: 'test',
      currentPackVersion: '1.0.0', // menor → hay update
      appVersion: '0.1.0',
    })
    expect(port.downloadManifest).toHaveBeenCalledOnce()
  })

  describe('cuando GitHub falla', () => {
    const params = { owner: 'test', repo: 'test', currentPackVersion: '1.0.0', appVersion: '0.1.0' }
    const failWith = (error: unknown, repoExists = false) => {
      const port = makeMockPort('v1.0.0', makeManifest('1.0.0'))
      vi.mocked(port.getLatestRelease).mockRejectedValue(error)
      vi.mocked(port.repoExists).mockResolvedValue(repoExists)
      return new CheckModpackUpdateUseCase(port).execute(params)
    }
    const httpError = (status: number) => Object.assign(new Error('HTTP'), { status, request: {}, response: { status } })

    it('un repo visible sin releases cuenta como al día', async () => {
      expect(await failWith(httpError(404), true)).toEqual({ updateAvailable: false, latestVersion: '1.0.0' })
    })

    it('un repo privado sin permiso no se muestra como al día', async () => {
      expect(await failWith(httpError(404))).toMatchObject({ problem: 'no-access' })
    })

    it('un token revocado se informa como falta de acceso', async () => {
      expect(await failWith(httpError(401))).toMatchObject({ problem: 'no-access' })
    })

    it('sin respuesta del servidor es falta de conexión', async () => {
      // Octokit pone status 500 a los fallos de red, pero sin response
      const error = Object.assign(new Error('fetch failed'), { status: 500, request: {} })
      expect(await failWith(error)).toMatchObject({ problem: 'offline' })
    })

    it('un release sin manifest se informa con su mensaje', async () => {
      expect(await failWith(new Error('No se encontró manifest.json'))).toMatchObject({
        problem: 'unknown',
        message: 'No se encontró manifest.json',
      })
    })
  })
})
