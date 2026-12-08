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
import { buildModUrlResolver, ManualDownloadRequiredError } from './ModUrlResolver'
import { CurseForgeModSource } from '../infrastructure/mod-sources/CurseForgeModSource'

type ModInput = Parameters<ReturnType<typeof buildModUrlResolver>['getDownloadUrl']>[0]
const asMod = (fields: Partial<ModInput>): ModInput => fields as ModInput

describe('ModUrlResolver', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should resolve local mod URL directly', async () => {
    const resolver = buildModUrlResolver()
    const mod = asMod({ source: 'local', downloadUrl: 'http://local.test/mod.jar', filename: 'test.jar' })
    
    const url = await resolver.getDownloadUrl(mod)
    expect(url).toBe('http://local.test/mod.jar')
  })

  it('should throw error if local mod has no downloadUrl', async () => {
    const resolver = buildModUrlResolver()
    const mod = asMod({ source: 'local', filename: 'test.jar' })
    
    await expect(resolver.getDownloadUrl(mod)).rejects.toThrow('Mod local sin downloadUrl')
  })

  it('should resolve Modrinth URL using ModrinthModSource', async () => {
    mocks.modrinth.resolve.mockResolvedValue({ downloadUrl: 'http://modrinth.test/mod.jar' })

    const resolver = buildModUrlResolver()
    const mod = asMod({ source: 'modrinth', sourceId: 'id', versionId: 'vid', filename: 'test.jar' })
    
    const url = await resolver.getDownloadUrl(mod)
    expect(url).toBe('http://modrinth.test/mod.jar')
    expect(mocks.modrinth.resolve).toHaveBeenCalledWith('id', 'vid')
  })

  it('should resolve CurseForge URL using CurseForgeModSource if apiKey is provided', async () => {
    mocks.curseforge.resolve.mockResolvedValue({ downloadUrl: 'http://cf.test/mod.jar' })

    const resolver = buildModUrlResolver('fake-api-key')
    const mod = asMod({ source: 'curseforge', sourceId: '123', versionId: '456', filename: 'test.jar' })
    
    const url = await resolver.getDownloadUrl(mod)
    expect(url).toBe('http://cf.test/mod.jar')
    expect(CurseForgeModSource).toHaveBeenCalledWith('fake-api-key')
  })

  it('should use the CurseForge link saved at publish time without an apiKey', async () => {
    const resolver = buildModUrlResolver()
    const mod = asMod({ source: 'curseforge', sourceId: '123', versionId: '456', filename: 'a.jar', downloadUrl: 'https://edge.forgecdn.net/files/456/a.jar' })

    expect(await resolver.getDownloadUrl(mod)).toBe('https://edge.forgecdn.net/files/456/a.jar')
    expect(CurseForgeModSource).not.toHaveBeenCalled()
  })

  it('should ask for a manual download when the author blocks API downloads', async () => {
    const resolver = buildModUrlResolver()
    const mod = asMod({ source: 'curseforge', sourceId: '123', versionId: '456', filename: 'a.jar', manualDownloadPage: 'https://www.curseforge.com/x/files/456' })

    const error = await resolver.getDownloadUrl(mod).catch(e => e)

    expect(error).toBeInstanceOf(ManualDownloadRequiredError)
    expect(error.pageUrl).toBe('https://www.curseforge.com/x/files/456')
  })

  it('should detect blocked downloads when resolving through the API', async () => {
    mocks.curseforge.resolve.mockResolvedValue({ downloadUrl: '', manualDownloadPage: 'https://www.curseforge.com/x/files/456' })
    const resolver = buildModUrlResolver('fake-api-key')
    const mod = asMod({ source: 'curseforge', sourceId: '123', versionId: '456', filename: 'a.jar' })

    await expect(resolver.getDownloadUrl(mod)).rejects.toBeInstanceOf(ManualDownloadRequiredError)
  })

  it('should throw error if CurseForge mod requested but no apiKey provided', async () => {
    const resolver = buildModUrlResolver()
    const mod = asMod({ source: 'curseforge', sourceId: '123', versionId: '456' })
    
    await expect(resolver.getDownloadUrl(mod)).rejects.toThrow('Se requiere curseForgeApiKey')
  })
})
