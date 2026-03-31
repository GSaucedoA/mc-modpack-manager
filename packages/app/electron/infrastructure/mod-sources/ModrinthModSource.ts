import axios, { type AxiosInstance } from 'axios'
import { writeFile } from 'fs/promises'
import { join } from 'path'
import type { ModSource, ModSearchResult, ModVersion, ModDependency } from '@mc-modpack-manager/shared'
import type {
  ModrinthSearchResponse,
  ModrinthSearchHit,
  ModrinthVersion,
  ModrinthDependency,
} from './modrinth-types'

const MODRINTH_API = 'https://api.modrinth.com/v2'
const USER_AGENT = 'MCModPackManager/0.1.0 (github.com/mc-modpack-manager)'

export class ModrinthModSource implements ModSource {
  readonly id = 'modrinth'
  readonly displayName = 'Modrinth'

  private readonly client: AxiosInstance = axios.create({
    baseURL: MODRINTH_API,
    headers: { 'User-Agent': USER_AGENT },
    timeout: 30_000,
  })

  async search(query: string, gameVersion: string, loader: string): Promise<ModSearchResult[]> {
    const facets = JSON.stringify([
      [`versions:${gameVersion}`],
      [`categories:${loader}`],
      ['project_type:mod'],
    ])

    const { data } = await this.client.get<ModrinthSearchResponse>('/search', {
      params: { query, facets, limit: 20 },
    })

    return data.hits.map((hit: ModrinthSearchHit) => ({
      sourceId: hit.project_id,
      name: hit.title,
      description: hit.description,
      ...(hit.icon_url ? { iconUrl: hit.icon_url } : {}),
      versions: [], // Se cargan bajo demanda con resolve()
    }))
  }

  /**
   * @param sourceId Project ID de Modrinth (ej: "AANobbMI")
   * @param versionId Version ID de Modrinth (ej: "AAAA1234")
   */
  async resolve(sourceId: string, versionId: string): Promise<ModVersion> {
    const { data } = await this.client.get<ModrinthVersion>(`/version/${versionId}`)

    const primaryFile = data.files.find(f => f.primary) ?? data.files[0]
    if (!primaryFile) {
      throw new ModrinthError(`No se encontraron archivos para versión ${versionId} de ${sourceId}`)
    }

    const dependencies: ModDependency[] = data.dependencies
      .filter(
        (d: ModrinthDependency) =>
          d.dependency_type === 'required' || d.dependency_type === 'optional',
      )
      .map((d: ModrinthDependency) => ({
        sourceId: d.project_id,
        type: d.dependency_type === 'required' ? ('required' as const) : ('optional' as const),
      }))

    return {
      versionId: data.id,
      name: data.name,
      gameVersions: data.game_versions,
      loaders: data.loaders,
      downloadUrl: primaryFile.url,
      // Modrinth provee SHA1; el SHA256 real se computa al publicar el manifest (Phase 8)
      sha256: primaryFile.hashes.sha1,
      fileSize: primaryFile.size,
      dependencies,
    }
  }

  /**
   * Obtiene la última versión compatible de un proyecto para un game version y loader.
   * Usado por el resolver de dependencias.
   */
  async getLatestVersionForProject(
    projectId: string,
    gameVersion: string,
    loader: string,
  ): Promise<ModVersion | null> {
    const { data } = await this.client.get<ModrinthVersion[]>(
      `/project/${projectId}/version`,
      {
        params: {
          game_versions: JSON.stringify([gameVersion]),
          loaders: JSON.stringify([loader]),
        },
      },
    )

    if (!data.length) return null
    // La API retorna versiones de más reciente a más antigua
    return this.resolve(projectId, data[0]!.id)
  }

  async download(
    version: ModVersion,
    destDir: string,
    onProgress?: (pct: number) => void,
  ): Promise<void> {
    const filename = version.downloadUrl.split('/').pop() ?? `${version.versionId}.jar`
    const destPath = join(destDir, filename)

    const response = await this.client.get<ArrayBuffer>(version.downloadUrl, {
      responseType: 'arraybuffer',
      onDownloadProgress: event => {
        if (event.total && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100))
        }
      },
    })

    await writeFile(destPath, Buffer.from(response.data))
    onProgress?.(100)
  }
}

export class ModrinthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ModrinthError'
  }
}
