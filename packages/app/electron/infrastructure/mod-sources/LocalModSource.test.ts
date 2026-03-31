import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { writeFile, mkdtemp, rm } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { LocalModSource, computeSha256, LocalModSourceError } from './LocalModSource'
import type { ModVersion } from '@mc-modpack-manager/shared'

describe('LocalModSource', () => {
  let tmpDir: string
  let source: LocalModSource

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), 'local-mod-test-'))
    source = new LocalModSource()
  })

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true })
  })

  describe('search()', () => {
    it('siempre retorna un array vacío', async () => {
      const results = await source.search('sodium', '1.21.1', 'neoforge')
      expect(results).toEqual([])
    })
  })

  describe('resolve()', () => {
    it('retorna un ModVersion con los metadatos del archivo', async () => {
      const filePath = join(tmpDir, 'mymod-1.0.0.jar')
      await writeFile(filePath, 'fake jar content')

      const version = await source.resolve(filePath, 'ignored')

      expect(version.name).toBe('mymod-1.0.0.jar')
      expect(version.downloadUrl).toContain('file://')
      expect(version.sha256).toHaveLength(64) // SHA256 hex
      expect(version.fileSize).toBeGreaterThan(0)
      expect(version.versionId).toBe(version.sha256)
      expect(version.dependencies).toEqual([])
    })

    it('usa el SHA256 como versionId', async () => {
      const filePath = join(tmpDir, 'test.jar')
      await writeFile(filePath, 'content')

      const version = await source.resolve(filePath, '_')
      const expectedHash = await computeSha256(filePath)

      expect(version.versionId).toBe(expectedHash)
      expect(version.sha256).toBe(expectedHash)
    })
  })

  describe('download()', () => {
    it('copia el archivo al directorio destino', async () => {
      const srcPath = join(tmpDir, 'source.jar')
      const destDir = join(tmpDir, 'dest')
      await writeFile(srcPath, 'jar data')

      const { mkdir } = await import('fs/promises')
      await mkdir(destDir)

      const version = await source.resolve(srcPath, '_')
      await source.download(version, destDir)

      const { readFile } = await import('fs/promises')
      const destContent = await readFile(join(destDir, 'source.jar'), 'utf-8')
      expect(destContent).toBe('jar data')
    })

    it('lanza LocalModSourceError si downloadUrl está vacío', async () => {
      const version: ModVersion = {
        versionId: 'abc',
        name: 'test.jar',
        gameVersions: [],
        loaders: [],
        downloadUrl: '',
        sha256: 'abc',
        fileSize: 0,
        dependencies: [],
      }

      await expect(source.download(version, tmpDir)).rejects.toThrow(LocalModSourceError)
    })

    it('llama a onProgress con 100 al terminar', async () => {
      const filePath = join(tmpDir, 'mod.jar')
      const destDir = join(tmpDir, 'out')
      await writeFile(filePath, 'data')
      const { mkdir } = await import('fs/promises')
      await mkdir(destDir)

      const version = await source.resolve(filePath, '_')
      const progress: number[] = []
      await source.download(version, destDir, pct => progress.push(pct))

      expect(progress).toContain(100)
    })
  })
})

describe('computeSha256()', () => {
  it('retorna el hash SHA256 del contenido del archivo', async () => {
    const tmpDir = await mkdtemp(join(tmpdir(), 'sha256-test-'))
    const filePath = join(tmpDir, 'file.bin')

    try {
      await writeFile(filePath, 'hello world')
      const hash = await computeSha256(filePath)
      // Verificamos que tiene la longitud correcta y solo hex
      expect(hash).toMatch(/^[0-9a-f]{64}$/)
      // El mismo contenido siempre produce el mismo hash
      const hash2 = await computeSha256(filePath)
      expect(hash).toBe(hash2)
    } finally {
      await rm(tmpDir, { recursive: true, force: true })
    }
  })
})
