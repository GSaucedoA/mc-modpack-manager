import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from './ipc/types'
import type {
  ElectronApi,
  CheckUpdateParams,
  CreateRepoParams,
  ConnectRepoParams,
  ModSourceSearchParams,
  ModSourceResolveParams,
  ModSourceResolveDepsParams,
  InstallModpackParams,
  ApplyMigrationsParams,
  ListProfilesParams,
  CreateOrUpdateProfileParams,
  LaunchParams,
  LaunchGameIpcParams,
  ListGameVersionsIpcParams,
  ListLoaderVersionsIpcParams,
} from './ipc/types'

function subscribe<T>(channel: string, callback: (event: T) => void): () => void {
  const listener = (_: Electron.IpcRendererEvent, payload: T): void => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: ElectronApi = {
  github: {
    loginStart: () =>
      ipcRenderer.invoke(IPC.GITHUB.LOGIN_START),
    loginWait: () =>
      ipcRenderer.invoke(IPC.GITHUB.LOGIN_WAIT),
    loginCancel: () =>
      ipcRenderer.invoke(IPC.GITHUB.LOGIN_CANCEL),
    validatePat: (pat: string) =>
      ipcRenderer.invoke(IPC.GITHUB.VALIDATE_PAT, pat),
    getUser: (pat: string) =>
      ipcRenderer.invoke(IPC.GITHUB.GET_USER, pat),
    listReleases: (params: { owner: string; repo: string }) =>
      ipcRenderer.invoke(IPC.GITHUB.LIST_RELEASES, params),
    createRelease: (params: { owner: string; repo: string; tag: string; name: string; body: string }) =>
      ipcRenderer.invoke(IPC.GITHUB.CREATE_RELEASE, params),
    uploadAsset: (params: { owner: string; repo: string; releaseId: number; name: string; path: string }) =>
      ipcRenderer.invoke(IPC.GITHUB.UPLOAD_ASSET, params),
  },
  modpack: {
    checkForUpdate: (params: CheckUpdateParams) =>
      ipcRenderer.invoke(IPC.MODPACK.CHECK_UPDATE, params),
    createRepo: (params: CreateRepoParams) =>
      ipcRenderer.invoke(IPC.MODPACK.CREATE_REPO, params),
    connectRepo: (params: ConnectRepoParams) =>
      ipcRenderer.invoke(IPC.MODPACK.CONNECT_REPO, params),
    install: (params: InstallModpackParams) =>
      ipcRenderer.invoke(IPC.MODPACK.INSTALL, params),
    applyMigrations: (params: ApplyMigrationsParams) =>
      ipcRenderer.invoke(IPC.MODPACK.APPLY_MIGRATIONS, params),
    scanLocalInstance: (instancePath: string) =>
      ipcRenderer.invoke(IPC.MODPACK.SCAN_LOCAL, instancePath),
    findRepos: (githubPat: string) =>
      ipcRenderer.invoke(IPC.MODPACK.FIND_REPOS, githubPat),
  },
  modSource: {
    search: (params: ModSourceSearchParams) =>
      ipcRenderer.invoke(IPC.MOD_SOURCE.SEARCH, params),
    resolve: (params: ModSourceResolveParams) =>
      ipcRenderer.invoke(IPC.MOD_SOURCE.RESOLVE, params),
    resolveDeps: (params: ModSourceResolveDepsParams) =>
      ipcRenderer.invoke(IPC.MOD_SOURCE.RESOLVE_DEPS, params),
  },
  launcher: {
    detect: () =>
      ipcRenderer.invoke(IPC.LAUNCHER.DETECT),
    listProfiles: (params: ListProfilesParams) =>
      ipcRenderer.invoke(IPC.LAUNCHER.LIST_PROFILES, params),
    createOrUpdateProfile: (params: CreateOrUpdateProfileParams) =>
      ipcRenderer.invoke(IPC.LAUNCHER.CREATE_OR_UPDATE_PROFILE, params),
    launch: (params: LaunchParams) =>
      ipcRenderer.invoke(IPC.LAUNCHER.LAUNCH, params),
  },
  system: {
    selectFolder: () =>
      ipcRenderer.invoke(IPC.SYSTEM.SELECT_FOLDER),
    selectFile: (filters) =>
      ipcRenderer.invoke(IPC.SYSTEM.SELECT_FILE, filters),
    getFileHash: (filePath) =>
      ipcRenderer.invoke(IPC.SYSTEM.GET_FILE_HASH, filePath),
    getAppVersion: () =>
      ipcRenderer.invoke(IPC.SYSTEM.GET_APP_VERSION),
    exportDiagnostics: () =>
      ipcRenderer.invoke(IPC.SYSTEM.EXPORT_DIAGNOSTICS),
    detectJava: () =>
      ipcRenderer.invoke(IPC.SYSTEM.DETECT_JAVA),
    createBackup: (instancePath) =>
      ipcRenderer.invoke(IPC.SYSTEM.CREATE_BACKUP, instancePath),
    openExternal: (url) =>
      ipcRenderer.invoke(IPC.SYSTEM.OPEN_EXTERNAL, url),
    openFolder: (folderPath) =>
      ipcRenderer.invoke(IPC.SYSTEM.OPEN_FOLDER, folderPath),
  },
  versions: {
    listLoaders: () =>
      ipcRenderer.invoke(IPC.VERSIONS.LIST_LOADERS),
    listGame: (params: ListGameVersionsIpcParams) =>
      ipcRenderer.invoke(IPC.VERSIONS.LIST_GAME, params),
    listLoaderVersions: (params: ListLoaderVersionsIpcParams) =>
      ipcRenderer.invoke(IPC.VERSIONS.LIST_LOADER_VERSIONS, params),
  },
  account: {
    overview: () => ipcRenderer.invoke(IPC.ACCOUNT.OVERVIEW),
    loginMicrosoft: () => ipcRenderer.invoke(IPC.ACCOUNT.LOGIN_MICROSOFT),
    setActive: (accountId: string) => ipcRenderer.invoke(IPC.ACCOUNT.SET_ACTIVE, accountId),
    remove: (accountId: string) => ipcRenderer.invoke(IPC.ACCOUNT.REMOVE, accountId),
  },
  game: {
    launch: (params: LaunchGameIpcParams) =>
      ipcRenderer.invoke(IPC.GAME.LAUNCH, params),
    onStage: callback => subscribe(IPC.GAME.STAGE, callback),
    onLog: callback => subscribe(IPC.GAME.LOG, callback),
    onExit: callback => subscribe(IPC.GAME.EXIT, callback),
  },
  appUpdate: {
    check: () =>
      ipcRenderer.invoke(IPC.APP_UPDATE.CHECK),
    download: () =>
      ipcRenderer.invoke(IPC.APP_UPDATE.DOWNLOAD),
    install: () =>
      ipcRenderer.invoke(IPC.APP_UPDATE.INSTALL),
  },
  admin: {
    publishRelease: (params) =>
      ipcRenderer.invoke(IPC.ADMIN.PUBLISH_RELEASE, params),
    generateServerMods: (params) =>
      ipcRenderer.invoke(IPC.ADMIN.GENERATE_SERVER_MODS, params),
    syncToServer: (params) =>
      ipcRenderer.invoke(IPC.ADMIN.SYNC_TO_SERVER, params),
  },
}

contextBridge.exposeInMainWorld('api', api)
