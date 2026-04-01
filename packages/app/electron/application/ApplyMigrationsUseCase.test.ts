import { describe, it, expect, vi } from 'vitest'
import { ApplyMigrationsUseCase } from './ApplyMigrationsUseCase'
import type { FileMigration, MigrationContext } from '@mc-modpack-manager/shared'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'

function makeManifest(migrations: ManifestVersion['migrations'] = []): ManifestVersion {
  return {
    packVersion: '1.1.0',
    packName: 'Test Pack',
    gameVersion: '1.21.1',
    loader: { id: 'neoforge', version: '21.1.0' },
    serverIp: '10.0.0.2:25565',
    changelog: '',
    minimumAppVersion: '0.1.0',
    mods: [],
    migrations,
  }
}

function makeMigration(id: string, canApply = true): FileMigration {
  return {
    id,
    displayName: id,
    canApply: vi.fn().mockResolvedValue(canApply),
    backup: vi.fn().mockResolvedValue(undefined),
    apply: vi.fn().mockResolvedValue(undefined),
  }
}

const fsMock = {
  ensureDir: vi.fn().mockResolvedValue(undefined),
} as unknown as FileSystemAdapter

const BASE_PARAMS = {
  instancePath: '/instance',
  oldVersion: '1.0.0',
  oldServerIp: '10.0.0.1:25565',
}

describe('ApplyMigrationsUseCase', () => {
  it('aplica migraciones que pueden ejecutarse', async () => {
    const migration = makeMigration('journeymap')
    const useCase = new ApplyMigrationsUseCase(
      new Map([['journeymap', migration]]),
      fsMock,
    )

    const result = await useCase.execute({
      ...BASE_PARAMS,
      manifest: makeManifest([
        { type: 'journeymap', params: {}, description: 'Migrar JourneyMap' },
      ]),
    })

    expect(migration.apply).toHaveBeenCalledOnce()
    expect(result.applied).toContain('journeymap')
    expect(result.skipped).toHaveLength(0)
    expect(result.failed).toHaveLength(0)
  })

  it('salta migraciones cuando canApply retorna false', async () => {
    const migration = makeMigration('journeymap', false)
    const useCase = new ApplyMigrationsUseCase(
      new Map([['journeymap', migration]]),
      fsMock,
    )

    const result = await useCase.execute({
      ...BASE_PARAMS,
      manifest: makeManifest([
        { type: 'journeymap', params: {}, description: 'Migrar JourneyMap' },
      ]),
    })

    expect(migration.apply).not.toHaveBeenCalled()
    expect(result.skipped).toContain('journeymap')
  })

  it('salta migraciones cuyo tipo no está registrado', async () => {
    const useCase = new ApplyMigrationsUseCase(new Map(), fsMock)

    const result = await useCase.execute({
      ...BASE_PARAMS,
      manifest: makeManifest([
        { type: 'unknown-migration', params: {}, description: 'Migración desconocida' },
      ]),
    })

    expect(result.skipped).toContain('unknown-migration')
  })

  it('registra en failed cuando apply lanza error, sin detener otras migraciones', async () => {
    const failing = makeMigration('generic-delete')
    vi.mocked(failing.apply).mockRejectedValue(new Error('archivo no encontrado'))
    const ok = makeMigration('generic-copy')

    const useCase = new ApplyMigrationsUseCase(
      new Map([
        ['generic-delete', failing],
        ['generic-copy', ok],
      ]),
      fsMock,
    )

    const result = await useCase.execute({
      ...BASE_PARAMS,
      manifest: makeManifest([
        { type: 'generic-delete', params: {}, description: 'Eliminar' },
        { type: 'generic-copy', params: {}, description: 'Copiar' },
      ]),
    })

    expect(result.failed).toHaveLength(1)
    expect(result.failed[0]?.id).toBe('generic-delete')
    expect(result.applied).toContain('generic-copy')
  })

  it('pasa params de la definición al contexto de la migración', async () => {
    const migration = makeMigration('generic-copy')
    const useCase = new ApplyMigrationsUseCase(
      new Map([['generic-copy', migration]]),
      fsMock,
    )

    await useCase.execute({
      ...BASE_PARAMS,
      manifest: makeManifest([
        { type: 'generic-copy', params: { src: 'foo', dest: 'bar' }, description: '' },
      ]),
    })

    const calledContext = vi.mocked(migration.apply).mock.calls[0]?.[0] as MigrationContext
    expect(calledContext.params).toEqual({ src: 'foo', dest: 'bar' })
  })

  it('hace backup antes de apply', async () => {
    const migration = makeMigration('journeymap')
    const callOrder: string[] = []
    vi.mocked(migration.backup).mockImplementation(async () => { callOrder.push('backup') })
    vi.mocked(migration.apply).mockImplementation(async () => { callOrder.push('apply') })

    const useCase = new ApplyMigrationsUseCase(
      new Map([['journeymap', migration]]),
      fsMock,
    )

    await useCase.execute({
      ...BASE_PARAMS,
      manifest: makeManifest([
        { type: 'journeymap', params: {}, description: '' },
      ]),
    })

    expect(callOrder.indexOf('backup')).toBeLessThan(callOrder.indexOf('apply'))
  })
})
