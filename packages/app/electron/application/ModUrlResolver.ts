import { ModrinthModSource } from '../infrastructure/mod-sources/ModrinthModSource'
import { CurseForgeModSource } from '../infrastructure/mod-sources/CurseForgeModSource'
import type { ManifestMod } from '@mc-modpack-manager/shared'

const modrinth = new ModrinthModSource()

export interface ModUrlResolverPort {
  getDownloadUrl(mod: ManifestMod): Promise<string>
}

export function buildModUrlResolver(curseForgeApiKey?: string): ModUrlResolverPort {
  return {
    async getDownloadUrl(mod: ManifestMod): Promise<string> {
      if (mod.source === 'local') {
        if (!mod.downloadUrl) throw new Error(`Mod local sin downloadUrl: ${mod.filename}`)
        return mod.downloadUrl
      }
      if (mod.source === 'modrinth') {
        const version = await modrinth.resolve(mod.sourceId, mod.versionId)
        return version.downloadUrl
      }
      if (mod.source === 'curseforge') {
        if (!curseForgeApiKey) throw new Error('Se requiere curseForgeApiKey para CurseForge')
        const cf = new CurseForgeModSource(curseForgeApiKey)
        const version = await cf.resolve(mod.sourceId, mod.versionId)
        return version.downloadUrl
      }
      throw new Error(`Fuente desconocida: ${mod.source}`)
    },
  }
}
