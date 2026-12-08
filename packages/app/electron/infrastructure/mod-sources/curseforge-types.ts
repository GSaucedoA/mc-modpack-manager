/** Tipos internos que mapean las respuestas de la API de CurseForge v1. */

export interface CurseForgeSearchResponse {
  data: CurseForgeMod[]
  pagination: { index: number; pageSize: number; resultCount: number; totalCount: number }
}

export interface CurseForgeMod {
  id: number
  name: string
  summary: string
  logo: CurseForgeLogo | null
  latestFilesIndexes: CurseForgeFileIndex[]
  links?: { websiteUrl: string | null }
  /** false: el autor no permite que terceros descarguen sus archivos por la API */
  allowModDistribution?: boolean | null
}

export interface CurseForgeModResponse {
  data: CurseForgeMod
}

export interface CurseForgeLogo {
  url: string
  thumbnailUrl: string
}

export interface CurseForgeFileIndex {
  gameVersion: string
  fileId: number
  filename: string
  releaseType: number
  gameVersionTypeId: number | null
  modLoader: CurseForgeModLoaderType | null
}

export interface CurseForgeFileResponse {
  data: CurseForgeFile
}

export interface CurseForgeFilesResponse {
  data: CurseForgeFile[]
}

export interface CurseForgeFile {
  id: number
  modId: number
  fileName: string
  fileDate: string
  fileLength: number
  /** null cuando el autor desactivó la distribución por API */
  downloadUrl: string | null
  hashes: CurseForgeHash[]
  dependencies: CurseForgeDependency[]
  gameVersions: string[]
  isAvailable: boolean
}

export interface CurseForgeHash {
  value: string
  /** 1 = SHA1, 2 = MD5 */
  algo: 1 | 2
}

export interface CurseForgeDependency {
  modId: number
  relationType: CurseForgeRelationType
}

/** 1=EmbeddedLibrary, 2=OptionalDependency, 3=RequiredDependency, 4=Tool, 5=Incompatible, 6=Include */
export type CurseForgeRelationType = 1 | 2 | 3 | 4 | 5 | 6

/**
 * Tipos de mod loader en CurseForge:
 * 0=Any, 1=Forge, 2=Cauldron, 3=LiteLoader, 4=Fabric, 5=Quilt, 6=NeoForge
 */
export type CurseForgeModLoaderType = 0 | 1 | 2 | 3 | 4 | 5 | 6

export const CURSEFORGE_LOADER_MAP: Record<string, CurseForgeModLoaderType> = {
  forge: 1,
  fabric: 4,
  quilt: 5,
  neoforge: 6,
}

export const MINECRAFT_GAME_ID = 432
