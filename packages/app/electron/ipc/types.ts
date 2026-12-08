import type { ManifestVersion, ModSearchResult, ModVersion } from '@mc-modpack-manager/shared'

// ─── Canales IPC ──────────────────────────────────────────────────────────────

export const IPC = {
  GITHUB: {
    LOGIN: 'github:login',
    VALIDATE_PAT: 'github:validate-pat',
    GET_USER: 'github:get-user',
    LIST_RELEASES: 'github:list-releases',
    CREATE_RELEASE: 'github:create-release',
    UPLOAD_ASSET: 'github:upload-asset',
  },
  MODPACK: {
    CHECK_UPDATE: 'modpack:check-update',
    CREATE_REPO: 'modpack:create-repo',
    CONNECT_REPO: 'modpack:connect-repo',
    INSTALL: 'modpack:install',
    APPLY_MIGRATIONS: 'modpack:apply-migrations',
    SCAN_LOCAL: 'modpack:scan-local',
  },
  MOD_SOURCE: {
    SEARCH: 'mod-source:search',
    RESOLVE: 'mod-source:resolve',
    RESOLVE_DEPS: 'mod-source:resolve-deps',
  },
  LAUNCHER: {
    DETECT: 'launcher:detect',
    LIST_PROFILES: 'launcher:list-profiles',
    CREATE_OR_UPDATE_PROFILE: 'launcher:create-or-update-profile',
    LAUNCH: 'launcher:launch',
  },
  SYSTEM: {
    SELECT_FOLDER: 'system:select-folder',
    SELECT_FILE: 'system:select-file',
    GET_FILE_HASH: 'system:get-file-hash',
    GET_APP_VERSION: 'system:get-app-version',
    EXPORT_DIAGNOSTICS: 'system:export-diagnostics',
    DETECT_JAVA: 'system:detect-java',
    CREATE_BACKUP: 'system:create-backup',
  },
  ADMIN: {
    PUBLISH_RELEASE: 'admin:publish-release',
    GENERATE_SERVER_MODS: 'admin:generate-server-mods',
    SYNC_TO_SERVER: 'admin:sync-to-server',
  },
  APP_UPDATE: {
    CHECK: 'app-update:check',
    DOWNLOAD: 'app-update:download',
    INSTALL: 'app-update:install',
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

export interface AppUpdateInfo {
  version: string
  releaseDate: string
  releaseNotes?: string
}

export interface JavaInfo {
  version: number | null
  fullVersion: string | null
  valid: boolean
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
  gameVersion?: string
  loader?: string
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

// ─── Launcher ─────────────────────────────────────────────────────────────────

export interface DetectedLauncher {
  id: string
  displayName: string
  installPath: string
}

export interface LauncherProfileInfo {
  id: string
  name: string
  instancePath: string
  gameVersion: string
  loaderVersion: string
}

export interface ListProfilesParams {
  launcherId: string
  customPath?: string
}

export interface CreateOrUpdateProfileParams {
  launcherId: string
  customPath?: string
  profile: LauncherProfileInfo
}

export interface LaunchParams {
  launcherId: string
  profileId: string
  customPath?: string
}

// ─── Install / Migrations ─────────────────────────────────────────────────────

export interface InstallModpackParams {
  manifest: ManifestVersion
  instancePath: string
  githubPat?: string
}

export interface InstallModpackResult {
  installed: string[]
  removed: string[]
  skipped: string[]
}

export interface ApplyMigrationsParams {
  manifest: ManifestVersion
  instancePath: string
  oldVersion: string
  oldServerIp?: string
}

export interface ApplyMigrationsResult {
  applied: string[]
  skipped: string[]
  failed: Array<{ id: string; error: string }>
}

// ─── Tipo del API expuesto al renderer ────────────────────────────────────────

export interface ElectronApi {
  github: {
    login: () => Promise<string>
    validatePat: (pat: string) => Promise<ValidatePatResult>
    getUser: (pat: string) => Promise<GetUserResult>
    listReleases: (params: { owner: string; repo: string }) => Promise<any[]>
    createRelease: (params: { owner: string; repo: string; tag: string; name: string; body: string }) => Promise<any>
    uploadAsset: (params: { owner: string; repo: string; releaseId: number; name: string; path: string }) => Promise<any>
  }
  modpack: {
    checkForUpdate: (params: CheckUpdateParams) => Promise<CheckUpdateResult>
    createRepo: (params: CreateRepoParams) => Promise<RepoResult>
    connectRepo: (params: ConnectRepoParams) => Promise<RepoResult>
    install: (params: InstallModpackParams) => Promise<InstallModpackResult>
    applyMigrations: (params: ApplyMigrationsParams) => Promise<ApplyMigrationsResult>
    scanLocalInstance: (instancePath: string) => Promise<ManifestVersion>
  }
  modSource: {
    search: (params: ModSourceSearchParams) => Promise<ModSearchResult[]>
    resolve: (params: ModSourceResolveParams) => Promise<ModVersion>
    resolveDeps: (params: ModSourceResolveDepsParams) => Promise<ModSourceResolveDepsResult>
  }
  launcher: {
    detect: () => Promise<DetectedLauncher[]>
    listProfiles: (params: ListProfilesParams) => Promise<LauncherProfileInfo[]>
    createOrUpdateProfile: (params: CreateOrUpdateProfileParams) => Promise<void>
    launch: (params: LaunchParams) => Promise<void>
  }
  system: {
    selectFolder: () => Promise<string | null>
    selectFile: (filters: Array<{ name: string; extensions: string[] }>) => Promise<string | null>
    getFileHash: (filePath: string) => Promise<string>
    getAppVersion: () => Promise<string>
    exportDiagnostics: () => Promise<boolean>
    detectJava: () => Promise<JavaInfo>
    createBackup: (instancePath: string) => Promise<string | null>
  }
  admin: {
    publishRelease: (params: { 
      owner: string; 
      repo: string; 
      manifest: ManifestVersion;
      tag: string;
      name: string;
      body: string;
    }) => Promise<void>
    generateServerMods: (params: { manifest: ManifestVersion; curseForgeApiKey?: string }) => Promise<string>
    syncToServer: (params: { 
      zipPath: string; 
      serverUrl: string; 
      apiKey: string;
      serverId: string;
    }) => Promise<void>
  }
  appUpdate: {
    check: () => Promise<AppUpdateInfo | null>
    download: () => Promise<void>
    install: () => Promise<void>
  }
}
