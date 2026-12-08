import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PublishReleaseUseCase } from './PublishReleaseUseCase'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import type { ModUrlResolverPort } from './ModUrlResolver'
import { writeFile } from 'fs/promises'
import type { ManifestVersion } from '@mc-modpack-manager/shared'

vi.mock('fs/promises')
vi.mock('electron', () => ({ app: { getVersion: () => '0.1.0' } }))

describe('PublishReleaseUseCase', () => {
  const mockGithub = {
    createRelease: vi.fn(),
    uploadAsset: vi.fn(),
  } as unknown as GitHubAdapter

  const mockFs = {
    downloadFile: vi.fn(),
    sha256: vi.fn(),
  } as unknown as FileSystemAdapter

  const mockResolver = {
    getDownloadUrl: vi.fn(),
  } as unknown as ModUrlResolverPort

  const useCase = new PublishReleaseUseCase(mockGithub, mockFs, mockResolver)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should update SHA256 if mod is from Modrinth or has SHA1 length', async () => {
    const manifest = {
      mods: [
        { filename: 'mod1.jar', source: 'modrinth', sha256: 'old-sha1-hash-40-chars-long-123456789012' },
        { filename: 'mod2.jar', source: 'curseforge', sha256: 'real-sha256-hash-that-is-64-chars-long-exactly-abcdef1234567890' }
      ]
    }

    mockResolver.getDownloadUrl = vi.fn().mockResolvedValue('http://download.test')
    mockFs.sha256 = vi.fn().mockResolvedValue('new-real-sha256')
    mockGithub.createRelease = vi.fn().mockResolvedValue({ id: 1 })

    await useCase.execute({
      owner: 'owner',
      repo: 'repo',
      manifest: manifest as unknown as ManifestVersion,
      tag: 'v1',
      name: 'Release 1',
      body: 'Body'
    })

    // mod1 debe ser actualizado
    expect(mockFs.downloadFile).toHaveBeenCalledWith('http://download.test', expect.stringContaining('mod1.jar'))
    expect(mockFs.sha256).toHaveBeenCalled()
    
    // El manifest final debe tener el nuevo hash
    expect(vi.mocked(writeFile)).toHaveBeenCalledWith(
      expect.any(String),
      expect.stringContaining('new-real-sha256'),
      'utf-8'
    )
    
    expect(mockGithub.createRelease).toHaveBeenCalledWith('owner', 'repo', 'v1', 'Release 1', 'Body')
    expect(mockGithub.uploadAsset).toHaveBeenCalled()
  })

  function publishedManifest(): ManifestVersion {
    const call = vi.mocked(writeFile).mock.calls.at(-1)
    return JSON.parse(call?.[1] as string)
  }

  const publishParams = (manifest: unknown) => ({ owner: 'o', repo: 'r', manifest: manifest as ManifestVersion, tag: 'v2', name: 'v2', body: '' })

  it('should save the CurseForge CDN link so players do not need an API key', async () => {
    const manifest = {
      mods: [{ filename: 'create.jar', source: 'curseforge', sourceId: '1', versionId: '2', sha256: 'a'.repeat(40) }],
    }
    mockResolver.getDownloadUrl = vi.fn().mockResolvedValue('https://edge.forgecdn.net/files/2/create.jar')
    mockFs.sha256 = vi.fn().mockResolvedValue('b'.repeat(64))
    mockGithub.createRelease = vi.fn().mockResolvedValue({ id: 1 })

    await useCase.execute(publishParams(manifest))

    expect(publishedManifest().mods[0]).toMatchObject({
      downloadUrl: 'https://edge.forgecdn.net/files/2/create.jar',
      sha256: 'b'.repeat(64),
    })
  })

  it('should keep the download page for CurseForge mods that block API downloads', async () => {
    const { ManualDownloadRequiredError } = await import('./ModUrlResolver')
    const manifest = {
      mods: [{ filename: 'optifine.jar', source: 'curseforge', sourceId: '1', versionId: '2', sha256: 'a'.repeat(40) }],
    }
    mockResolver.getDownloadUrl = vi.fn().mockRejectedValue(
      new ManualDownloadRequiredError('optifine.jar', 'https://www.curseforge.com/x/files/2'),
    )
    mockGithub.createRelease = vi.fn().mockResolvedValue({ id: 1 })

    await useCase.execute(publishParams(manifest))

    const mod = publishedManifest().mods[0]
    expect(mod?.manualDownloadPage).toBe('https://www.curseforge.com/x/files/2')
    expect(mod?.downloadUrl).toBeUndefined()
    expect(mockFs.downloadFile).not.toHaveBeenCalled()
  })

  it('should not download again a CurseForge mod already pinned in a previous release', async () => {
    const manifest = {
      mods: [{ filename: 'create.jar', source: 'curseforge', sourceId: '1', versionId: '2', sha256: 'b'.repeat(64), downloadUrl: 'https://edge.forgecdn.net/files/2/create.jar' }],
    }
    mockGithub.createRelease = vi.fn().mockResolvedValue({ id: 1 })

    await useCase.execute(publishParams(manifest))

    expect(mockResolver.getDownloadUrl).not.toHaveBeenCalled()
    expect(mockFs.downloadFile).not.toHaveBeenCalled()
  })
})
