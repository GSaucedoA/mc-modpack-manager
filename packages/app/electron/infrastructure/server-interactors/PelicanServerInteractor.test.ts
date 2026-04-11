import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { PelicanServerInteractor } from './PelicanServerInteractor'
import { readFile } from 'fs/promises'

vi.mock('axios')
vi.mock('fs/promises')

describe('PelicanServerInteractor', () => {
  const config = {
    baseUrl: 'http://panel.test',
    apiKey: 'fake-key',
    serverId: 'server-1'
  }
  const interactor = new PelicanServerInteractor(config)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should get server status', async () => {
    vi.mocked(axios.get).mockResolvedValue({
      data: { attributes: { current_state: 'running' } }
    })

    const status = await interactor.getStatus()
    expect(status.online).toBe(true)
    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('/resources'),
      expect.any(Object)
    )
  })

  it('should restart server', async () => {
    vi.mocked(axios.post).mockResolvedValue({})

    await interactor.restart()
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/power'),
      { signal: 'restart' },
      expect.any(Object)
    )
  })

  it('should upload server mods', async () => {
    // 1. Mock de URL de subida
    vi.mocked(axios.get).mockResolvedValue({
      data: { attributes: { url: 'http://upload.test' } }
    })
    // 2. Mock de lectura de archivo
    vi.mocked(readFile).mockResolvedValue(Buffer.from('zip-content'))
    // 3. Mock de subida
    vi.mocked(axios.post).mockResolvedValue({})

    await interactor.uploadServerMods('/path/to/mods.zip')

    expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('/files/upload'), expect.any(Object))
    expect(axios.post).toHaveBeenCalledWith('http://upload.test', expect.any(FormData), expect.any(Object))
  })
})
