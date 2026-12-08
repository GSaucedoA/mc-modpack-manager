import { create } from 'zustand'

export interface AppUpdateInfo {
  version: string
  releaseDate: string
  releaseNotes?: string
}

type AppUpdateState = 
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'update-available'; info: AppUpdateInfo }
  | { state: 'downloading'; progress: number }
  | { state: 'ready-to-install'; info: AppUpdateInfo }
  | { state: 'error'; message: string }

interface AppUpdateStore {
  status: AppUpdateState
  setStatus: (status: AppUpdateState) => void
  checkForAppUpdate: () => Promise<void>
  downloadAppUpdate: () => Promise<void>
  installAppUpdate: () => Promise<void>
}

export const useAppUpdateStore = create<AppUpdateStore>((set) => ({
  status: { state: 'idle' },
  setStatus: (status) => set({ status }),

  checkForAppUpdate: async () => {
    set({ status: { state: 'checking' } })
    try {
      const info = await window.api.appUpdate.check()
      if (info) {
        set({ status: { state: 'update-available', info } })
      } else {
        set({ status: { state: 'idle' } })
      }
    } catch (error) {
      set({ status: { state: 'error', message: error instanceof Error ? error.message : 'Error desconocido' } })
    }
  },

  downloadAppUpdate: async () => {
    const previous = useAppUpdateStore.getState().status
    if (previous.state !== 'update-available') return
    set({ status: { state: 'downloading', progress: 0 } })
    try {
      await window.api.appUpdate.download()
      // La descarga real es asíncrona vía eventos en el main process,
      // pero para simplificar asumimos que termina cuando resuelve la promesa.
      // En una implementación real, usaríamos IPC para el progreso.
      set({ status: { state: 'ready-to-install', info: previous.info } })
    } catch (error) {
      set({ status: { state: 'error', message: error instanceof Error ? error.message : 'Error al descargar' } })
    }
  },

  installAppUpdate: async () => {
    try {
      await window.api.appUpdate.install()
    } catch (error) {
      set({ status: { state: 'error', message: error instanceof Error ? error.message : 'Error al instalar' } })
    }
  }
}))
