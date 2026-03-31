import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from './ipc/types'
import type {
  ElectronApi,
  CheckUpdateParams,
  CreateRepoParams,
  ConnectRepoParams,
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
  },
}

contextBridge.exposeInMainWorld('api', api)
