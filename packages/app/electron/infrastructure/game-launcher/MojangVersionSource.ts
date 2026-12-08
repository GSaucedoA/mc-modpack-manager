import { getVersionList } from '@xmcl/installer'
import type { GameVersionInfo, GameVersionSourcePort } from '../../application/ListVersionsUseCase'

const CACHE_TTL_MS = 10 * 60 * 1000

/** Manifiesto oficial de versiones de Mojang, con caché en memoria. */
export class MojangVersionSource implements GameVersionSourcePort {
  private cache: { at: number; versions: GameVersionInfo[] } | null = null

  async list(): Promise<GameVersionInfo[]> {
    if (this.cache && Date.now() - this.cache.at < CACHE_TTL_MS) return this.cache.versions

    const manifest = await getVersionList()
    const versions = manifest.versions.map(v => ({
      id: v.id,
      type: toVersionType(v.type),
      releaseTime: v.releaseTime,
    }))
    this.cache = { at: Date.now(), versions }
    return versions
  }
}

function toVersionType(type: string): GameVersionInfo['type'] {
  return type === 'release' || type === 'snapshot' ? type : 'old'
}
