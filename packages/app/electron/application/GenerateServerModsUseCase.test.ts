import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GenerateServerModsUseCase } from './GenerateServerModsUseCase'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import type { ModUrlResolverPort } from './ModUrlResolver'
import type { ManifestVersion } from '@mc-modpack-manager/shared'

const mockZipInstance = {
  addLocalFolder: vi.fn(),
  writeZip: vi.fn(),
}

vi.mock('adm-zip', () => {
  return {
    default: vi.fn().mockImplementation(() => mockZipInstance)
  }
})
import AdmZip from 'adm-zip'

vi.mock('fs/promises')

describe('GenerateServerModsUseCase', () => {
  const mockFs = {
    downloadFile: vi.fn(),
  } as unknown as FileSystemAdapter

  const mockResolver = {
    getDownloadUrl: vi.fn(),
  } as unknown as ModUrlResolverPort

  const useCase = new GenerateServerModsUseCase(mockFs, mockResolver)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should only include server or both mods in ZIP', async () => {
    const manifest = {
      packVersion: '1.0.0',
      mods: [
        { filename: 'client.jar', side: 'client' },
        { filename: 'server.jar', side: 'server' },
        { filename: 'both.jar', side: 'both' },
      ]
    }

    mockResolver.getDownloadUrl = vi.fn().mockResolvedValue('http://test.url')
    
    await useCase.execute(manifest as unknown as ManifestVersion)

    // Solo se deben bajar 2 mods (server y both)
    expect(mockFs.downloadFile).toHaveBeenCalledTimes(2)
    expect(mockFs.downloadFile).toHaveBeenCalledWith('http://test.url', expect.stringContaining('server.jar'))
    expect(mockFs.downloadFile).toHaveBeenCalledWith('http://test.url', expect.stringContaining('both.jar'))
    expect(mockFs.downloadFile).not.toHaveBeenCalledWith('http://test.url', expect.stringContaining('client.jar'))

    // Debe crear el ZIP
    expect(AdmZip).toHaveBeenCalled()
    expect(mockZipInstance.addLocalFolder).toHaveBeenCalled()
    expect(mockZipInstance.writeZip).toHaveBeenCalled()
  })
})
