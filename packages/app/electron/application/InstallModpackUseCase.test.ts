import { describe, it, expect, vi, beforeEach } from 'vitest'
import { join } from 'path'
import { InstallModpackUseCase } from './InstallModpackUseCase'
import { ManualDownloadRequiredError } from './ModUrlResolver'
import type { ModUrlResolverPort, DownloaderPort } from './InstallModpackUseCase'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'

function makeManifest(mods: ManifestVersion['mods'] = []): ManifestVersion {
  return {
    packVersion: '1.0.0',
    packName: 'Test Pack',
    gameVersion: '1.21.1',
    loader: { id: 'neoforge', version: '21.1.0' },
    serverIp: '127.0.0.1:25565',
    changelog: '',
    minimumAppVersion: '0.1.0',
    mods,
    migrations: [],
  }
}

function makeMod(filename: string, side: 'client' | 'server' | 'both' = 'both'): ManifestVersion['mods'][number] {
  return {
    filename,
    sourceId: filename,
    versionId: 'v1',
    source: 'modrinth',
    side,
    sha256: 'abc'.repeat(21) + 'a', // 64 chars
  }
}

const INSTANCE = '/instance'
const MODS_DIR = join(INSTANCE, 'mods')

function buildDeps() {
  const fs = {
    ensureDir: vi.fn().mockResolvedValue(undefined),
    listFiles: vi.fn().mockResolvedValue([]),
    remove: vi.fn().mockResolvedValue(undefined),
    exists: vi.fn().mockReturnValue(false),
    copyDir: vi.fn().mockResolvedValue(undefined),
  } as unknown as FileSystemAdapter

  const resolver: ModUrlResolverPort = {
    getDownloadUrl: vi.fn().mockResolvedValue('https://cdn.example.com/mod.jar'),
  }

  const downloader: DownloaderPort = {
    download: vi.fn().mockResolvedValue(undefined),
    fileMatchesSha256: vi.fn().mockResolvedValue(false),
  }

  return { fs, resolver, downloader }
}

describe('InstallModpackUseCase', () => {
  let deps: ReturnType<typeof buildDeps>

  beforeEach(() => {
    deps = buildDeps()
  })

  it('descarga mods que no están en disco', async () => {
    const manifest = makeManifest([makeMod('sodium.jar')])
    const useCase = new InstallModpackUseCase(deps.fs, deps.resolver, deps.downloader)

    const result = await useCase.execute({ manifest, instancePath: INSTANCE })

    expect(deps.downloader.download).toHaveBeenCalledOnce()
    expect(result.installed).toContain('sodium.jar')
    expect(result.skipped).toHaveLength(0)
  })

  it('continúa la instalación y reporta los mods que hay que bajar a mano', async () => {
    vi.mocked(deps.resolver.getDownloadUrl).mockImplementation(async mod => {
      if (mod.filename === 'optifine.jar') throw new ManualDownloadRequiredError('optifine.jar', 'https://www.curseforge.com/x/files/1')
      return 'https://cdn.example.com/mod.jar'
    })
    const manifest = makeManifest([makeMod('optifine.jar'), makeMod('sodium.jar')])
    const useCase = new InstallModpackUseCase(deps.fs, deps.resolver, deps.downloader)

    const result = await useCase.execute({ manifest, instancePath: INSTANCE })

    expect(result.manual).toEqual([{ filename: 'optifine.jar', pageUrl: 'https://www.curseforge.com/x/files/1' }])
    expect(result.installed).toEqual(['sodium.jar'])
    expect(deps.downloader.download).toHaveBeenCalledOnce()
  })

  it('salta mods que ya están instalados con SHA256 correcto', async () => {
    vi.mocked(deps.downloader.fileMatchesSha256).mockResolvedValue(true)

    const manifest = makeManifest([makeMod('sodium.jar')])
    const useCase = new InstallModpackUseCase(deps.fs, deps.resolver, deps.downloader)

    const result = await useCase.execute({ manifest, instancePath: INSTANCE })

    expect(deps.downloader.download).not.toHaveBeenCalled()
    expect(result.skipped).toContain('sodium.jar')
  })

  it('elimina mods que ya no están en el manifest', async () => {
    vi.mocked(deps.fs.listFiles).mockResolvedValue(['old-mod.jar'])

    const manifest = makeManifest([]) // Sin mods en manifest
    const useCase = new InstallModpackUseCase(deps.fs, deps.resolver, deps.downloader)

    const result = await useCase.execute({ manifest, instancePath: INSTANCE })

    expect(deps.fs.remove).toHaveBeenCalledWith(join(MODS_DIR, 'old-mod.jar'))
    expect(result.removed).toContain('old-mod.jar')
  })

  it('no instala mods de side server', async () => {
    const manifest = makeManifest([
      makeMod('client-only.jar', 'client'),
      makeMod('server-only.jar', 'server'),
      makeMod('both.jar', 'both'),
    ])
    const useCase = new InstallModpackUseCase(deps.fs, deps.resolver, deps.downloader)

    const result = await useCase.execute({ manifest, instancePath: INSTANCE })

    expect(result.installed).not.toContain('server-only.jar')
    expect(result.installed).toContain('client-only.jar')
    expect(result.installed).toContain('both.jar')
  })

  it('crea backup antes de cualquier descarga', async () => {
    vi.mocked(deps.fs.exists).mockReturnValue(true)

    const manifest = makeManifest([makeMod('mod.jar')])
    const useCase = new InstallModpackUseCase(deps.fs, deps.resolver, deps.downloader)

    const copyDirCalls: string[] = []
    vi.mocked(deps.fs.copyDir).mockImplementation(async (src) => {
      copyDirCalls.push(src)
    })
    vi.mocked(deps.downloader.download).mockImplementation(async () => {
      copyDirCalls.push('DOWNLOAD')
    })

    await useCase.execute({ manifest, instancePath: INSTANCE })

    // El backup (copyDir del mods dir) debe ser anterior a cualquier descarga
    const backupIdx = copyDirCalls.findIndex(c => c.includes('mods'))
    const downloadIdx = copyDirCalls.indexOf('DOWNLOAD')
    expect(backupIdx).toBeLessThan(downloadIdx)
  })

  it('emite eventos de progreso correctamente', async () => {
    const manifest = makeManifest([makeMod('mod.jar')])
    const events: string[] = []

    const useCase = new InstallModpackUseCase(deps.fs, deps.resolver, deps.downloader)
    await useCase.execute({
      manifest,
      instancePath: INSTANCE,
      onProgress: e => events.push(e.type),
    })

    expect(events).toContain('backup')
    expect(events).toContain('downloading')
    expect(events).toContain('done')
  })
})
