import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { writeFile, mkdir, rm, mkdtemp } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { GenericCopyMigration } from './GenericCopyMigration'
import { GenericDeleteMigration } from './GenericDeleteMigration'
import type { MigrationContext } from '@mc-modpack-manager/shared'

function makeContext(instancePath: string, params: Record<string, string> = {}): MigrationContext {
  return {
    instancePath,
    oldVersion: '1.0.0',
    newVersion: '1.1.0',
    params,
  }
}

describe('GenericCopyMigration', () => {
  let tmpDir: string
  let migration: GenericCopyMigration

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), 'copy-test-'))
    migration = new GenericCopyMigration()
  })

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true })
  })

  it('canApply retorna false si no hay parámetro src', async () => {
    const ctx = makeContext(tmpDir, { dest: 'out' })
    expect(await migration.canApply(ctx)).toBe(false)
  })

  it('canApply retorna false si el src no existe', async () => {
    const ctx = makeContext(tmpDir, { src: 'nonexistent', dest: 'out' })
    expect(await migration.canApply(ctx)).toBe(false)
  })

  it('canApply retorna true si el src existe', async () => {
    await mkdir(join(tmpDir, 'src-dir'))
    const ctx = makeContext(tmpDir, { src: 'src-dir', dest: 'out' })
    expect(await migration.canApply(ctx)).toBe(true)
  })

  it('copia el directorio de src a dest', async () => {
    const srcDir = join(tmpDir, 'options')
    await mkdir(srcDir)
    await writeFile(join(srcDir, 'settings.json'), '{}')

    const ctx = makeContext(tmpDir, { src: 'options', dest: 'options-migrated' })
    await migration.apply(ctx)

    expect(existsSync(join(tmpDir, 'options-migrated', 'settings.json'))).toBe(true)
  })

  it('lanza si no hay parámetros src o dest', async () => {
    const ctx = makeContext(tmpDir, {})
    await expect(migration.apply(ctx)).rejects.toThrow('requiere parámetros')
  })

  it('lanza si el src no existe al aplicar', async () => {
    const ctx = makeContext(tmpDir, { src: 'ghost-dir', dest: 'out' })
    await expect(migration.apply(ctx)).rejects.toThrow('Origen no encontrado')
  })
})

describe('GenericDeleteMigration', () => {
  let tmpDir: string
  let migration: GenericDeleteMigration

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), 'delete-test-'))
    migration = new GenericDeleteMigration()
  })

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true })
  })

  it('canApply retorna false si no hay target', async () => {
    const ctx = makeContext(tmpDir, {})
    expect(await migration.canApply(ctx)).toBe(false)
  })

  it('canApply retorna false si el target no existe', async () => {
    const ctx = makeContext(tmpDir, { target: 'ghost' })
    expect(await migration.canApply(ctx)).toBe(false)
  })

  it('canApply retorna true si el target existe', async () => {
    await writeFile(join(tmpDir, 'old-config.cfg'), 'data')
    const ctx = makeContext(tmpDir, { target: 'old-config.cfg' })
    expect(await migration.canApply(ctx)).toBe(true)
  })

  it('elimina el target', async () => {
    const filePath = join(tmpDir, 'to-delete.txt')
    await writeFile(filePath, 'content')

    const ctx = makeContext(tmpDir, { target: 'to-delete.txt' })
    await migration.apply(ctx)

    expect(existsSync(filePath)).toBe(false)
  })

  it('no lanza si el target ya no existe', async () => {
    const ctx = makeContext(tmpDir, { target: 'already-gone.txt' })
    await expect(migration.apply(ctx)).resolves.toBeUndefined()
  })

  it('lanza si no hay target', async () => {
    const ctx = makeContext(tmpDir, {})
    await expect(migration.apply(ctx)).rejects.toThrow('requiere el parámetro')
  })
})
