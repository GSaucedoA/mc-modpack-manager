import { ipcMain } from 'electron'
import type { ModSearchResult, ModVersion } from '@mc-modpack-manager/shared'
import { ModrinthModSource } from '../infrastructure/mod-sources/ModrinthModSource'
import { CurseForgeModSource } from '../infrastructure/mod-sources/CurseForgeModSource'
import { LocalModSource } from '../infrastructure/mod-sources/LocalModSource'
import { ResolveDependenciesUseCase } from '../application/ResolveDependenciesUseCase'
import type { VersionResolverPort } from '../application/ResolveDependenciesUseCase'
import { IPC } from './types'
import type {
  ModSourceSearchParams,
  ModSourceResolveParams,
  ModSourceResolveDepsParams,
  ModSourceResolveDepsResult,
} from './types'

const modrinth = new ModrinthModSource()
const local = new LocalModSource()

function getModSource(source: string, curseForgeApiKey?: string) {
  switch (source) {
    case 'modrinth':
      return modrinth
    case 'curseforge':
      if (!curseForgeApiKey) throw new Error('Se requiere curseForgeApiKey para CurseForge')
      return new CurseForgeModSource(curseForgeApiKey)
    case 'local':
      return local
    default:
      throw new Error(`Fuente desconocida: ${source}`)
  }
}

function buildResolvers(curseForgeApiKey?: string): Map<string, VersionResolverPort> {
  const resolvers = new Map<string, VersionResolverPort>()
  resolvers.set('modrinth', modrinth)
  if (curseForgeApiKey) {
    resolvers.set('curseforge', new CurseForgeModSource(curseForgeApiKey))
  }
  return resolvers
}

export function registerModSourceIpcHandlers(): void {
  ipcMain.handle(
    IPC.MOD_SOURCE.SEARCH,
    async (_, params: ModSourceSearchParams): Promise<ModSearchResult[]> => {
      const source = getModSource(params.source, params.curseForgeApiKey)
      return source.search(params.query, params.gameVersion, params.loader)
    },
  )

  ipcMain.handle(
    IPC.MOD_SOURCE.RESOLVE,
    async (_, params: ModSourceResolveParams): Promise<ModVersion> => {
      const source = getModSource(params.source, params.curseForgeApiKey)

      if (params.versionId === 'latest') {
        if (!params.gameVersion || !params.loader) {
          throw new Error('gameVersion y loader son requeridos para resolver "latest"')
        }

        if (source instanceof CurseForgeModSource || source instanceof ModrinthModSource) {
          const version = await source.getLatestVersionForProject(
            params.sourceId,
            params.gameVersion,
            params.loader
          )
          if (!version) throw new Error('No se encontró una versión compatible')
          return version
        }
      }

      return source.resolve(params.sourceId, params.versionId)
    },
  )

  ipcMain.handle(
    IPC.MOD_SOURCE.RESOLVE_DEPS,
    async (_, params: ModSourceResolveDepsParams): Promise<ModSourceResolveDepsResult> => {
      const resolvers = buildResolvers(params.curseForgeApiKey)
      const useCase = new ResolveDependenciesUseCase(resolvers)

      const result = await useCase.execute({
        mods: params.mods,
        gameVersion: params.gameVersion,
        loader: params.loader,
      })

      return {
        resolved: [...result.resolved.values()].map(entry => ({
          source: entry.source,
          version: entry.version,
        })),
        unresolved: result.unresolved,
      }
    },
  )
}
