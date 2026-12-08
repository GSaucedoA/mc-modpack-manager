import { ModrinthModSource } from '../infrastructure/mod-sources/ModrinthModSource'
import { CurseForgeModSource } from '../infrastructure/mod-sources/CurseForgeModSource'
import type { ManifestMod } from '@mc-modpack-manager/shared'

const modrinth = new ModrinthModSource()

export interface ModUrlResolverPort {
  /**
   * URL directa del archivo del mod.
   * @throws ManualDownloadRequiredError si el autor no permite descargas automáticas
   */
  getDownloadUrl(mod: ManifestMod): Promise<string>
}

export class ManualDownloadRequiredError extends Error {
  constructor(
    readonly filename: string,
    readonly pageUrl: string,
  ) {
    super(`${filename} se debe descargar a mano desde ${pageUrl}`)
    this.name = 'ManualDownloadRequiredError'
  }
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
        return resolveCurseForge(mod, curseForgeApiKey)
      }

      throw new Error(`Fuente desconocida: ${mod.source}`)
    },
  }
}

/**
 * Los jugadores usan el enlace que el creador guardó al publicar, sin API key.
 * Solo el creador (al publicar) consulta la API de CurseForge.
 */
async function resolveCurseForge(mod: ManifestMod, apiKey: string | undefined): Promise<string> {
  if (mod.manualDownloadPage) throw new ManualDownloadRequiredError(mod.filename, mod.manualDownloadPage)
  if (mod.downloadUrl) return mod.downloadUrl

  if (!apiKey) {
    throw new Error(
      `Se requiere curseForgeApiKey para ${mod.filename}: el pack se publicó sin enlaces de CurseForge, el creador debe volver a publicarlo`,
    )
  }
  const version = await new CurseForgeModSource(apiKey).resolve(mod.sourceId, mod.versionId)
  if (version.manualDownloadPage) throw new ManualDownloadRequiredError(mod.filename, version.manualDownloadPage)
  return version.downloadUrl
}
