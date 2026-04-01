import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface DetectedLauncher {
  id: string
  displayName: string
  installPath: string
}

interface LauncherStore {
  /** Launchers detectados en el sistema */
  detected: DetectedLauncher[]
  /** ID del launcher seleccionado por el usuario */
  selectedLauncherId: string | null
  /** ID del perfil activo en el launcher seleccionado */
  activeProfileId: string | null

  setDetected: (launchers: DetectedLauncher[]) => void
  selectLauncher: (id: string) => void
  setActiveProfile: (profileId: string) => void
  clearLauncher: () => void
}

export const useLauncherStore = create<LauncherStore>()(
  persist(
    set => ({
      detected: [],
      selectedLauncherId: null,
      activeProfileId: null,

      setDetected: launchers => set({ detected: launchers }),

      selectLauncher: id => set({ selectedLauncherId: id, activeProfileId: null }),

      setActiveProfile: profileId => set({ activeProfileId: profileId }),

      clearLauncher: () =>
        set({ selectedLauncherId: null, activeProfileId: null }),
    }),
    {
      name: 'launcher-store',
      partialize: state => ({
        selectedLauncherId: state.selectedLauncherId,
        activeProfileId: state.activeProfileId,
      }),
    },
  ),
)
