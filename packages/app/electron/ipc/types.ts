import type { ManifestVersion, ModSearchResult, ModVersion } from '@mc-modpack-manager/shared'

// ─── Canales IPC ──────────────────────────────────────────────────────────────

export const IPC = {
  GITHUB: {
    VALIDATE_PAT: 'github:validate-pat',
    GET_USER: 'github:get-user',
  },
  MODPACK: {
    CHECK_UPDATE: 'modpack:check-update',
    CREATE_REPO: 'modpack:create-repo',
    CONNECT_REPO: 'modpack:connect-repo',
  },
  MOD_SOURCE: {
    SEARCH: 'mod-source:search',
    RESOLVE: 'mod-source:resolve',
    RESOLVE_DEPS: 'mod-source:resolve-deps',
  },
} as const

// ─── Request / Response types ─────────────────────────────────────────────────

export interface ValidatePatResult {
  valid: boolean
  login?: string
  avatarUrl?: string
}

export interface GetUserResult {
  login: string
  avatarUrl: string
}

export interface CheckUpdateParams {
  owner: string
  repo: string
  currentPackVersion: string
  appVersion: string
}

export type CheckUpdateResult =
  | { updateAvailable: false; latestVersion: string }
  | { updateAvailable: true; latestVersion: string; manifest: ManifestVersion }
  | { updateAvailable: false; latestVersion: string; appUpdateRequired: true; minimumAppVersion: string }

export interface CreateRepoParams {
  repoName: string
}

export interface ConnectRepoParams {
  owner: string
  repoName: string
}

export interface RepoResult {
  owner: string
  repo: string
  htmlUrl: string
  created: boolean
}

// ─── Mod Sources ─────────────────────────────────────────────────────────────

export interface ModSourceSearchParams {
  source: 'modrinth' | 'curseforge' | 'local'
  query: string
  gameVersion: string
  loader: string
  /** Requerida solo para source: 'curseforge' */
  curseForgeApiKey?: string
}

export interface ModSourceResolveParams {
  source: 'modrinth' | 'curseforge' | 'local'
  sourceId: string
  versionId: string
  curseForgeApiKey?: string
}

export interface ModSourceResolveDepsParams {
  mods: Array<{ source: string; sourceId: string; versionId: string }>
  gameVersion: string
  loader: string
  curseForgeApiKey?: string
}

export interface ResolvedDep {
  source: string
  version: ModVersion
}

export interface ModSourceResolveDepsResult {
  resolved: ResolvedDep[]
  unresolved: string[]
}

// ─── Tipo del API expuesto al renderer ────────────────────────────────────────

export interface ElectronApi {
  github: {
    validatePat: (pat: string) => Promise<ValidatePatResult>
    getUser: (pat: string) => Promise<GetUserResult>
  }
  modpack: {
    checkForUpdate: (params: CheckUpdateParams) => Promise<CheckUpdateResult>
    createRepo: (params: CreateRepoParams) => Promise<RepoResult>
    connectRepo: (params: ConnectRepoParams) => Promise<RepoResult>
  }
  modSource: {
    search: (params: ModSourceSearchParams) => Promise<ModSearchResult[]>
    resolve: (params: ModSourceResolveParams) => Promise<ModVersion>
    resolveDeps: (params: ModSourceResolveDepsParams) => Promise<ModSourceResolveDepsResult>
  }
}
