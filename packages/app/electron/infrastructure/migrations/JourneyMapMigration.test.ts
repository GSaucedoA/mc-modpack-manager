import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { writeFile, mkdir, rm, mkdtemp } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { JourneyMapMigration } from './JourneyMapMigration'
import type { MigrationContext } from '@mc-modpack-manager/shared'

const OLD_IP = '10.0.0.1:25565'
const NEW_IP = '10.0.0.2:25565'
const OLD_DIR_NAME = '10.0.0.1_25565'
const NEW_DIR_NAME = '10.0.0.2_25565'

function makeContext(instancePath: string): MigrationContext {
  return {
    instancePath,
    oldVersion: '1.0.0',
    newVersion: '1.1.0',
    oldServerIp: OLD_IP,
    newServerIp: NEW_IP,
  }
}

async function createJMDir(instancePath: string, dirName: string): Promise<string> {
  const mpDir = join(instancePath, 'journeymap', 'data', 'mp')
  const serverDir = join(mpDir, dirName)
  await mkdir(serverDir, { recursive: true })
  await writeFile(join(serverDir, 'waypoints.json'), '{}')
  return serverDir
}

describe('JourneyMapMigration', () => {
  let tmpDir: string
  let migration: JourneyMapMigration

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), 'jm-test-'))
    migration = new JourneyMapMigration()
  })

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true })
  })

  describe('canApply()', () => {
    it('retorna false si no hay oldServerIp', async () => {
      const ctx: MigrationContext = {
        instancePath: tmpDir,
        oldVersion: '1.0.0',
        newVersion: '1.1.0',
        newServerIp: NEW_IP,
      }
      expect(await migration.canApply(ctx)).toBe(false)
    })

    it('retorna false si oldServerIp === newServerIp', async () => {
      const ctx: MigrationContext = {
        instancePath: tmpDir,
        oldVersion: '1.0.0',
        newVersion: '1.1.0',
        oldServerIp: NEW_IP,
        newServerIp: NEW_IP,
      }
      expect(await migration.canApply(ctx)).toBe(false)
    })

    it('retorna false si el directorio mp no existe', async () => {
      expect(await migration.canApply(makeContext(tmpDir))).toBe(false)
    })

    it('retorna true cuando existe la carpeta con la IP antigua', async () => {
      await createJMDir(tmpDir, OLD_DIR_NAME)
      expect(await migration.canApply(makeContext(tmpDir))).toBe(true)
    })

    it('retorna true con fallback a carpeta más reciente', async () => {
      await createJMDir(tmpDir, 'some-uuid-folder')
      expect(await migration.canApply(makeContext(tmpDir))).toBe(true)
    })
  })

  describe('apply()', () => {
    it('copia la carpeta de la IP antigua a la nueva', async () => {
      await createJMDir(tmpDir, OLD_DIR_NAME)

      await migration.apply(makeContext(tmpDir))

      const mpDir = join(tmpDir, 'journeymap', 'data', 'mp')
      const { existsSync } = await import('fs')
      expect(existsSync(join(mpDir, NEW_DIR_NAME))).toBe(true)
      expect(existsSync(join(mpDir, NEW_DIR_NAME, 'waypoints.json'))).toBe(true)
    })

    it('no sobreescribe si el directorio destino ya existe', async () => {
      const mpDir = join(tmpDir, 'journeymap', 'data', 'mp')
      await createJMDir(tmpDir, OLD_DIR_NAME)
      const destDir = join(mpDir, NEW_DIR_NAME)
      await mkdir(destDir, { recursive: true })
      await writeFile(join(destDir, 'existing.json'), '{"existing":true}')

      await migration.apply(makeContext(tmpDir))

      const { readFile } = await import('fs/promises')
      const content = await readFile(join(destDir, 'existing.json'), 'utf-8')
      expect(content).toContain('existing')
    })

    it('lanza si no hay oldServerIp', async () => {
      const ctx: MigrationContext = {
        instancePath: tmpDir,
        oldVersion: '1.0.0',
        newVersion: '1.1.0',
        newServerIp: NEW_IP,
      }
      await expect(migration.apply(ctx)).rejects.toThrow()
    })

    it('lanza si no encuentra ninguna carpeta fuente', async () => {
      await expect(migration.apply(makeContext(tmpDir))).rejects.toThrow()
    })
  })

  describe('backup()', () => {
    it('copia la carpeta de la IP antigua al directorio de backup', async () => {
      await createJMDir(tmpDir, OLD_DIR_NAME)
      const backupDir = join(tmpDir, 'backup')
      await mkdir(backupDir, { recursive: true })

      await migration.backup(makeContext(tmpDir), backupDir)

      const { existsSync } = await import('fs')
      expect(existsSync(join(backupDir, 'journeymap-mp', 'waypoints.json'))).toBe(true)
    })

    it('no lanza si no hay carpeta fuente', async () => {
      const backupDir = join(tmpDir, 'backup')
      await mkdir(backupDir, { recursive: true })
      await expect(migration.backup(makeContext(tmpDir), backupDir)).resolves.toBeUndefined()
    })
  })
})
