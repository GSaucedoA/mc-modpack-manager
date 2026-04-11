import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PublishReleaseUseCase } from './PublishReleaseUseCase'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import type { ModUrlResolverPort } from './ModUrlResolver'
import { writeFile, mkdir, rm } from 'fs/promises'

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
    const manifest: any = {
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
      manifest,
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
})
