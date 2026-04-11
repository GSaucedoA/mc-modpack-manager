import { describe, it, expect, vi, beforeEach } from 'vitest'

// 1. Definir mocks usando vi.hoisted para evitar ReferenceError
const mocks = vi.hoisted(() => ({
  modrinth: { resolve: vi.fn() },
  curseforge: { resolve: vi.fn() },
}))

// 2. Mockear los módulos
vi.mock('../infrastructure/mod-sources/ModrinthModSource', () => ({
  ModrinthModSource: vi.fn().mockImplementation(() => mocks.modrinth)
}))

vi.mock('../infrastructure/mod-sources/CurseForgeModSource', () => ({
  CurseForgeModSource: vi.fn().mockImplementation(() => mocks.curseforge)
}))

// 3. Importar el componente bajo prueba
import { buildModUrlResolver } from './ModUrlResolver'
import { CurseForgeModSource } from '../infrastructure/mod-sources/CurseForgeModSource'

describe('ModUrlResolver', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should resolve local mod URL directly', async () => {
    const resolver = buildModUrlResolver()
    const mod: any = { source: 'local', downloadUrl: 'http://local.test/mod.jar', filename: 'test.jar' }
    
    const url = await resolver.getDownloadUrl(mod)
    expect(url).toBe('http://local.test/mod.jar')
  })

  it('should throw error if local mod has no downloadUrl', async () => {
    const resolver = buildModUrlResolver()
    const mod: any = { source: 'local', filename: 'test.jar' }
    
    await expect(resolver.getDownloadUrl(mod)).rejects.toThrow('Mod local sin downloadUrl')
  })

  it('should resolve Modrinth URL using ModrinthModSource', async () => {
    mocks.modrinth.resolve.mockResolvedValue({ downloadUrl: 'http://modrinth.test/mod.jar' })

    const resolver = buildModUrlResolver()
    const mod: any = { source: 'modrinth', sourceId: 'id', versionId: 'vid', filename: 'test.jar' }
    
    const url = await resolver.getDownloadUrl(mod)
    expect(url).toBe('http://modrinth.test/mod.jar')
    expect(mocks.modrinth.resolve).toHaveBeenCalledWith('id', 'vid')
  })

  it('should resolve CurseForge URL using CurseForgeModSource if apiKey is provided', async () => {
    mocks.curseforge.resolve.mockResolvedValue({ downloadUrl: 'http://cf.test/mod.jar' })

    const resolver = buildModUrlResolver('fake-api-key')
    const mod: any = { source: 'curseforge', sourceId: '123', versionId: '456', filename: 'test.jar' }
    
    const url = await resolver.getDownloadUrl(mod)
    expect(url).toBe('http://cf.test/mod.jar')
    expect(CurseForgeModSource).toHaveBeenCalledWith('fake-api-key')
  })

  it('should throw error if CurseForge mod requested but no apiKey provided', async () => {
    const resolver = buildModUrlResolver()
    const mod: any = { source: 'curseforge', sourceId: '123', versionId: '456' }
    
    await expect(resolver.getDownloadUrl(mod)).rejects.toThrow('Se requiere curseForgeApiKey')
  })
})
