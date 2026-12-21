import type { LaunchSettings, ManifestVersion, ModLoaderVersion, ModSearchResult, ModVersion } from '@mc-modpack-manager/shared'

// ─── Canales IPC ──────────────────────────────────────────────────────────────

export const IPC = {
  GITHUB: {
    LOGIN_START: 'github:login-start',
    LOGIN_WAIT: 'github:login-wait',
    LOGIN_CANCEL: 'github:login-cancel',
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
    FIND_REPOS: 'modpack:find-repos',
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
    OPEN_EXTERNAL: 'system:open-external',
    OPEN_FOLDER: 'system:open-folder',
  },
  ADMIN: {
    PUBLISH_RELEASE: 'admin:publish-release',
    GENERATE_SERVER_MODS: 'admin:generate-server-mods',
    SYNC_TO_SERVER: 'admin:sync-to-server',
  },
  VERSIONS: {
    LIST_LOADERS: 'versions:list-loaders',
    LIST_GAME: 'versions:list-game',
    LIST_LOADER_VERSIONS: 'versions:list-loader-versions',
  },
  ACCOUNT: {
    OVERVIEW: 'account:overview',
    LOGIN_MICROSOFT: 'account:login-microsoft',
    SET_ACTIVE: 'account:set-active',
    REMOVE: 'account:remove',
  },
  GAME: {
    LAUNCH: 'game:launch',
    /** Eventos main → renderer */
    STAGE: 'game:stage',
    LOG: 'game:log',
    EXIT: 'game:exit',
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
  /** Al reiniciar la app el proceso main no tiene el token; el renderer lo reenvía */
  githubPat?: string
}

export type CheckUpdateResult =
  | { updateAvailable: false; latestVersion: string }
  | { updateAvailable: true; latestVersion: string; manifest: ManifestVersion }
  | { updateAvailable: false; latestVersion: string; appUpdateRequired: true; minimumAppVersion: string }
  | { updateAvailable: false; latestVersion: string; problem: 'no-access' | 'offline' | 'unknown'; message: string }

export interface CreateRepoParams {
  repoName: string
}

export interface ConnectRepoParams {
  owner: string
  repoName: string
}

export interface FoundModpackRepo {
  owner: string
  repo: string
  htmlUrl: string
  private: boolean
  /** null: el pack existe pero aún no tiene versiones publicadas */
  latestVersion: string | null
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
  /** Mods que hay que descargar a mano (el autor bloquea las descargas por API) */
  manual: Array<{ filename: string; pageUrl: string }>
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

// ─── Versiones ────────────────────────────────────────────────────────────────

export interface ListGameVersionsIpcParams {
  loaderId: string
  includeSnapshots: boolean
}

export interface ListLoaderVersionsIpcParams {
  loaderId: string
  gameVersion: string
}

// ─── Cuentas ──────────────────────────────────────────────────────────────────

export interface AccountSummary {
  id: string
  type: 'microsoft'
  username: string
  uuid: string
  ownsGame: boolean
}

export interface AccountsOverviewIpc {
  accounts: AccountSummary[]
  activeAccountId: string | null
}

export type AccountActionResult =
  | { ok: true; overview: AccountsOverviewIpc }
  | { ok: false; code: string; message: string }

// ─── Juego ────────────────────────────────────────────────────────────────────

export type GameLaunchStage = 'minecraft' | 'java' | 'loader' | 'libraries' | 'account' | 'launching'

export interface LaunchGameIpcParams {
  instancePath: string
  settings: LaunchSettings
  joinServer: boolean
}

export type LaunchGameErrorCode =
  | 'pack-not-installed'
  | 'loader-unsupported'
  | 'account-required'
  | 'account-not-verified'
  | 'account-error'
  | 'already-running'
  | 'java-unavailable'
  | 'unknown'

export type LaunchGameIpcResult =
  | { ok: true; pid: number }
  | { ok: false; code: LaunchGameErrorCode; message: string }

export interface GameStageEvent {
  instancePath: string
  stage: GameLaunchStage
}

export interface GameLogEvent {
  instancePath: string
  lines: string[]
}

export interface GameExitEvent {
  instancePath: string
  code: number | null
  /** Últimas líneas del log, para explicar un cierre inesperado */
  lastLines: string[]
}

export interface GitHubDeviceCode {
  /** Código que el usuario escribe en GitHub */
  userCode: string
  verificationUri: string
  /** ms desde epoch */
  expiresAt: number
}

// ─── Tipo del API expuesto al renderer ────────────────────────────────────────

export interface ElectronApi {
  github: {
    /** Pide un código de GitHub, lo copia y abre github.com/login/device */
    loginStart: () => Promise<GitHubDeviceCode>
    /** Espera a que el usuario autorice y devuelve el token */
    loginWait: () => Promise<string>
    loginCancel: () => Promise<void>
    validatePat: (pat: string) => Promise<ValidatePatResult>
    getUser: (pat: string) => Promise<GetUserResult>
    listReleases: (params: { owner: string; repo: string }) => Promise<unknown[]>
    createRelease: (params: { owner: string; repo: string; tag: string; name: string; body: string }) => Promise<unknown>
    uploadAsset: (params: { owner: string; repo: string; releaseId: number; name: string; path: string }) => Promise<unknown>
  }
  modpack: {
    checkForUpdate: (params: CheckUpdateParams) => Promise<CheckUpdateResult>
    createRepo: (params: CreateRepoParams) => Promise<RepoResult>
    connectRepo: (params: ConnectRepoParams) => Promise<RepoResult>
    install: (params: InstallModpackParams) => Promise<InstallModpackResult>
    applyMigrations: (params: ApplyMigrationsParams) => Promise<ApplyMigrationsResult>
    scanLocalInstance: (instancePath: string) => Promise<ManifestVersion>
    findRepos: (githubPat: string) => Promise<FoundModpackRepo[]>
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
    /** Solo abre enlaces https en el navegador del sistema */
    openExternal: (url: string) => Promise<void>
    openFolder: (folderPath: string) => Promise<void>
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
  versions: {
    listLoaders: () => Promise<Array<{ id: string; displayName: string }>>
    listGame: (params: ListGameVersionsIpcParams) => Promise<Array<{ id: string; type: 'release' | 'snapshot' | 'old'; releaseTime: string }>>
    listLoaderVersions: (params: ListLoaderVersionsIpcParams) => Promise<ModLoaderVersion[]>
  }
  account: {
    overview: () => Promise<AccountsOverviewIpc>
    loginMicrosoft: () => Promise<AccountActionResult>
    setActive: (accountId: string) => Promise<AccountActionResult>
    remove: (accountId: string) => Promise<AccountActionResult>
  }
  game: {
    launch: (params: LaunchGameIpcParams) => Promise<LaunchGameIpcResult>
    /** Cada suscripción devuelve la función para cancelarla */
    onStage: (callback: (event: GameStageEvent) => void) => () => void
    onLog: (callback: (event: GameLogEvent) => void) => () => void
    onExit: (callback: (event: GameExitEvent) => void) => () => void
  }
  appUpdate: {
    check: () => Promise<AppUpdateInfo | null>
    download: () => Promise<void>
    install: () => Promise<void>
  }
}
