import axios, { type AxiosInstance } from 'axios'
import { writeFile } from 'fs/promises'
import { join } from 'path'
import type { ModSource, ModSearchResult, ModVersion, ModDependency } from '@mc-modpack-manager/shared'
import type {
  CurseForgeSearchResponse,
  CurseForgeMod,
  CurseForgeModResponse,
  CurseForgeFileResponse,
  CurseForgeFilesResponse,
  CurseForgeFile,
  CurseForgeDependency,
} from './curseforge-types'
import {
  CURSEFORGE_LOADER_MAP,
  MINECRAFT_GAME_ID,
} from './curseforge-types'

const CURSEFORGE_API = 'https://api.curseforge.com/v1'
const MODS_CLASS_ID = 6
const SORT_BY_POPULARITY = 2

export class CurseForgeModSource implements ModSource {
  readonly id = 'curseforge'
  readonly displayName = 'CurseForge'

  private readonly client: AxiosInstance

  constructor(apiKey: string) {
    this.client = axios.create({
      baseURL: CURSEFORGE_API,
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      timeout: 30_000,
    })
  }

  async search(query: string, gameVersion: string, loader: string): Promise<ModSearchResult[]> {
    const modLoaderType = CURSEFORGE_LOADER_MAP[loader.toLowerCase()] ?? 0

    const { data } = await this.client.get<CurseForgeSearchResponse>('/mods/search', {
      params: {
        gameId: MINECRAFT_GAME_ID,
        // Sin classId la búsqueda mezcla modpacks, resource packs y mundos con los mods
        classId: MODS_CLASS_ID,
        searchFilter: query,
        gameVersion,
        modLoaderType,
        sortField: SORT_BY_POPULARITY,
        sortOrder: 'desc',
        pageSize: 20,
      },
    })

    return data.data.map((mod: CurseForgeMod) => ({
      sourceId: String(mod.id),
      name: mod.name,
      description: mod.summary,
      ...(mod.logo ? { iconUrl: mod.logo.thumbnailUrl } : {}),
      versions: [],
    }))
  }

  /**
   * @param sourceId Mod ID de CurseForge como string (ej: "394468")
   * @param versionId File ID de CurseForge como string (ej: "4505697")
   */
  async resolve(sourceId: string, versionId: string): Promise<ModVersion> {
    const modId = Number(sourceId)
    const fileId = Number(versionId)

    const { data: fileResp } = await this.client.get<CurseForgeFileResponse>(
      `/mods/${modId}/files/${fileId}`,
    )
    const file = fileResp.data

    // CurseForge solo da SHA1 (algo 1) y MD5 (algo 2). El SHA1 de 40 caracteres hace que
    // la publicación descargue el archivo y calcule el SHA256 real.
    const sha1Hash = file.hashes.find(h => h.algo === 1)

    const dependencies: ModDependency[] = file.dependencies
      .filter((d: CurseForgeDependency) => d.relationType === 3 || d.relationType === 2)
      .map((d: CurseForgeDependency) => ({
        sourceId: String(d.modId),
        type: d.relationType === 3 ? ('required' as const) : ('optional' as const),
      }))

    const manualDownloadPage = file.downloadUrl ? null : await this.filePageUrl(modId, fileId)

    return {
      versionId: String(file.id),
      name: file.fileName,
      gameVersions: file.gameVersions,
      loaders: [],
      downloadUrl: file.downloadUrl ?? '',
      ...(manualDownloadPage ? { manualDownloadPage } : {}),
      sha256: sha1Hash?.value ?? '',
      fileSize: file.fileLength,
      dependencies,
    }
  }

  /** Página del archivo en curseforge.com, para descargarlo a mano. */
  private async filePageUrl(modId: number, fileId: number): Promise<string> {
    const { data } = await this.client.get<CurseForgeModResponse>(`/mods/${modId}`)
    const websiteUrl = data.data.links?.websiteUrl ?? `https://www.curseforge.com/projects/${modId}`
    return `${websiteUrl.replace(/\/$/, '')}/files/${fileId}`
  }

  /**
   * Obtiene la última versión compatible de un mod para un game version y loader.
   * Usado por el resolver de dependencias.
   */
  async getLatestVersionForProject(
    modId: string,
    gameVersion: string,
    loader: string,
  ): Promise<ModVersion | null> {
    const modLoaderType = CURSEFORGE_LOADER_MAP[loader.toLowerCase()] ?? 0

    const { data } = await this.client.get<CurseForgeFilesResponse>(
      `/mods/${modId}/files`,
      {
        params: {
          gameVersion,
          modLoaderType,
          pageSize: 1,
          sortOrder: 'desc',
        },
      },
    )

    if (!data.data.length) return null
    const file: CurseForgeFile = data.data[0]!
    return this.resolve(modId, String(file.id))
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

  async getLatestVersions(modIds: string[], gameVersion: string, loader: string): Promise<Record<string, ModVersion>> {
    if (modIds.length === 0) return {}
    
    const modLoaderType = CURSEFORGE_LOADER_MAP[loader.toLowerCase()] ?? 0
    const results: Record<string, ModVersion> = {}

    // La API de CurseForge permite pedir hasta 200 mods de una vez en /mods
    // Pero para simplificar y asegurar compatibilidad exacta de versión/loader,
    // usaremos un enfoque de mapeo de archivos recientes.
    const { data: modsResp } = await this.client.post<{ data: CurseForgeMod[] }>('/mods', {
      modIds: modIds.map(Number)
    })

    for (const mod of modsResp.data) {
      // Buscamos en sus archivos recientes el que coincida con nuestro juego y loader
      const latestFile = mod.latestFilesIndexes.find(f => 
        f.gameVersion === gameVersion && 
        (f.modLoader === modLoaderType || f.modLoader === 0)
      )

      if (latestFile) {
        results[String(mod.id)] = {
          versionId: String(latestFile.fileId),
          name: latestFile.filename,
          gameVersions: [latestFile.gameVersion],
          loaders: [loader],
          downloadUrl: '', // No la necesitamos para comparar, solo para descargar después
          sha256: '',
          fileSize: 0,
          dependencies: [],
        }
      }
    }

    return results
  }
}

export class CurseForgeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CurseForgeError'
  }
}
