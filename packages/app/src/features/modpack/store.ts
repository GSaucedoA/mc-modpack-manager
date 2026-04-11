import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Modpack, ManifestVersion } from '@mc-modpack-manager/shared'

type UpdateStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'up-to-date'; latestVersion: string }
  | { state: 'update-available'; latestVersion: string; manifest: ManifestVersion }
  | { state: 'app-update-required'; minimumAppVersion: string }
  | { state: 'offline' }
  | { state: 'error'; message: string }

interface ModpackStore {
  currentModpack: Modpack | null
  onboardingComplete: boolean
  updateStatus: UpdateStatus
  githubPat: string | null
  curseForgeApiKey: string | null
  serverSyncSettings?: {
    baseUrl: string
    apiKey: string
    serverId: string
  }

  setCurrentModpack: (modpack: Modpack | null) => void
  completeOnboarding: (modpack: Modpack) => void
  resetOnboarding: () => void
  setUpdateStatus: (status: UpdateStatus) => void
  setGithubPat: (pat: string | null) => void
  setCurseForgeApiKey: (key: string | null) => void
  setServerSyncSettings: (settings: { baseUrl: string; apiKey: string; serverId: string }) => void
  applyUpdate: (newVersion: string) => void
}

export const useModpackStore = create<ModpackStore>()(
  persist(
    set => ({
      currentModpack: null,
      onboardingComplete: false,
      updateStatus: { state: 'idle' },
      githubPat: null,
      curseForgeApiKey: null,
      // serverSyncSettings: undefined

      setCurrentModpack: modpack => set({ currentModpack: modpack }),

      completeOnboarding: modpack =>
        set({ currentModpack: modpack, onboardingComplete: true }),

      resetOnboarding: () =>
        set({
          currentModpack: null,
          onboardingComplete: false,
          updateStatus: { state: 'idle' },
        }),

      setUpdateStatus: status => set({ updateStatus: status }),

      setGithubPat: pat => set({ githubPat: pat }),

      setCurseForgeApiKey: key => set({ curseForgeApiKey: key }),

      setServerSyncSettings: settings => set({ serverSyncSettings: settings }),

      // Actualiza la versión instalada después de un update exitoso
      applyUpdate: newVersion =>
        set(state => ({
          currentModpack: state.currentModpack
            ? { ...state.currentModpack, currentPackVersion: newVersion }
            : null,
          updateStatus: { state: 'up-to-date', latestVersion: newVersion },
        })),
    }),
    {
      name: 'modpack-store',
      // El PAT y la API Key no se persisten en localStorage por seguridad
      partialize: state => ({
        currentModpack: state.currentModpack,
        onboardingComplete: state.onboardingComplete,
        serverSyncSettings: state.serverSyncSettings,
      }),
    },
  ),
)
