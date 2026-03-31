/** Tipos internos que mapean las respuestas de la API de Modrinth v2. */

export interface ModrinthSearchResponse {
  hits: ModrinthSearchHit[]
  total_hits: number
  offset: number
  limit: number
}

export interface ModrinthSearchHit {
  project_id: string
  slug: string
  title: string
  description: string
  icon_url: string | null
  categories: string[]
  latest_version: string
  downloads: number
}

export interface ModrinthVersion {
  id: string
  project_id: string
  name: string
  version_number: string
  game_versions: string[]
  loaders: string[]
  files: ModrinthFile[]
  dependencies: ModrinthDependency[]
  date_published: string
}

export interface ModrinthFile {
  url: string
  filename: string
  primary: boolean
  size: number
  hashes: {
    sha512: string
    sha1: string
  }
}

export interface ModrinthDependency {
  project_id: string
  version_id: string | null
  dependency_type: 'required' | 'optional' | 'incompatible' | 'embedded'
}
