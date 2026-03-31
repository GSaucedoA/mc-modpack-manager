import type { ManifestVersion } from '@mc-modpack-manager/shared'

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
}
