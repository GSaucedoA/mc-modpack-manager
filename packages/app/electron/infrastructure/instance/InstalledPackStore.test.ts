import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import { InstalledPackStore } from './InstalledPackStore'

const manifest: ManifestVersion = {
  packVersion: '1.5.0',
  packName: 'Mi Servidor SMP',
  gameVersion: '1.21.1',
  loader: { id: 'neoforge', version: '21.1.77' },
  serverIp: 'play.example.net',
  changelog: '',
  minimumAppVersion: '0.1.0',
  mods: [],
  migrations: [],
}

describe('InstalledPackStore', () => {
  let dir: string
  const store = new InstalledPackStore()

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'mcmm-installed-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('should return null when the instance has nothing installed yet', async () => {
    expect(await store.read(dir)).toBeNull()
  })

  it('should remember the target and server of the installed manifest', async () => {
    await store.writeFromManifest(dir, manifest)

    const installed = await store.read(dir)

    expect(installed?.packVersion).toBe('1.5.0')
    expect(installed?.target).toEqual({ gameVersion: '1.21.1', loader: { id: 'neoforge', version: '21.1.77' } })
    expect(installed?.serverAddress).toBe('play.example.net')
  })
})
