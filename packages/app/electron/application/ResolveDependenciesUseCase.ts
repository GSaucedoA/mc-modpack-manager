import type { ModVersion } from '@mc-modpack-manager/shared'

/**
 * Puerto para obtener la última versión compatible de un mod en una fuente concreta.
 * Lo implementan ModrinthModSource y CurseForgeModSource.
 */
export interface VersionResolverPort {
  readonly id: string
  getLatestVersionForProject(
    projectId: string,
    gameVersion: string,
    loader: string,
  ): Promise<ModVersion | null>
  resolve(sourceId: string, versionId: string): Promise<ModVersion>
}

export interface ModToResolve {
  /** ID de la fuente: "modrinth" | "curseforge" | "local" */
  source: string
  /** ID del proyecto/mod en la fuente */
  sourceId: string
  /** ID de la versión específica ya conocida */
  versionId: string
}

export interface ResolveDependenciesParams {
  mods: ModToResolve[]
  gameVersion: string
  loader: string
}

export interface ResolveDependenciesResult {
  /** Todos los mods resueltos (originales + dependencias transitivas) sin duplicados */
  resolved: Map<string, { source: string; version: ModVersion }>
  /** sourceId de dependencias que no pudieron resolverse */
  unresolved: string[]
}

export class ResolveDependenciesUseCase {
  constructor(private readonly resolvers: Map<string, VersionResolverPort>) {}

  async execute(params: ResolveDependenciesParams): Promise<ResolveDependenciesResult> {
    const { mods, gameVersion, loader } = params
    const resolved = new Map<string, { source: string; version: ModVersion }>()
    const unresolved: string[] = []

    // Cola de trabajo: empezar con los mods explícitos
    const queue: ModToResolve[] = [...mods]

    while (queue.length > 0) {
      const item = queue.shift()!
      const key = `${item.source}:${item.sourceId}:${item.versionId}`

      if (resolved.has(key)) continue

      const resolver = this.resolvers.get(item.source)
      if (!resolver) {
        unresolved.push(`${item.source}:${item.sourceId}`)
        continue
      }

      let version: ModVersion
      try {
        version = await resolver.resolve(item.sourceId, item.versionId)
      } catch {
        unresolved.push(`${item.source}:${item.sourceId}`)
        continue
      }

      resolved.set(key, { source: item.source, version })

      // Encolar dependencias required no resueltas aún
      for (const dep of version.dependencies) {
        if (dep.type !== 'required') continue

        // Verificar si ya está en el conjunto resuelto (por sourceId, cualquier versión)
        const alreadyResolved = [...resolved.keys()].some(k =>
          k.startsWith(`${item.source}:${dep.sourceId}:`),
        )
        if (alreadyResolved) continue

        // Resolver la última versión compatible de la dependencia
        const depVersion = await resolver
          .getLatestVersionForProject(dep.sourceId, gameVersion, loader)
          .catch(() => null)

        if (!depVersion) {
          unresolved.push(`${item.source}:${dep.sourceId}`)
          continue
        }

        queue.push({
          source: item.source,
          sourceId: dep.sourceId,
          versionId: depVersion.versionId,
        })
      }
    }

    return { resolved, unresolved }
  }
}
