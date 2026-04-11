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
} from './ipc/types'

const api: ElectronApi = {
  github: {
    validatePat: (pat: string) =>
      ipcRenderer.invoke(IPC.GITHUB.VALIDATE_PAT, pat),
    getUser: (pat: string) =>
      ipcRenderer.invoke(IPC.GITHUB.GET_USER, pat),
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
  },
}

contextBridge.exposeInMainWorld('api', api)
