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
  modpacks: Modpack[]
  activeModpackId: string | null
  onboardingComplete: boolean
  updateStatus: UpdateStatus
  githubPat: string | null
  curseForgeApiKey: string | null
  serverSyncSettings?: {
    baseUrl: string
    apiKey: string
    serverId: string
  }

  // Getters (compatibilidad)
  currentModpack: Modpack | null

  setCurrentModpack: (modpack: Modpack | null) => void
  addModpack: (modpack: Modpack) => void
  removeModpack: (id: string) => void
  selectModpack: (id: string) => void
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
    (set, get) => ({
      modpacks: [],
      activeModpackId: null,
      onboardingComplete: false,
      updateStatus: { state: 'idle' },
      githubPat: null,
      curseForgeApiKey: null,

      // Getter para compatibilidad con código existente
      get currentModpack() {
        const state = get()
        return state.modpacks.find(m => m.id === state.activeModpackId) ?? null
      },

      setCurrentModpack: modpack => {
        if (!modpack) {
          set({ activeModpackId: null })
          return
        }
        set(state => {
          const exists = state.modpacks.find(m => m.id === modpack.id)
          const nextModpacks = exists 
            ? state.modpacks.map(m => m.id === modpack.id ? modpack : m)
            : [...state.modpacks, modpack]
          return { modpacks: nextModpacks, activeModpackId: modpack.id }
        })
      },

      addModpack: modpack => set(state => ({
        modpacks: [...state.modpacks, modpack],
        activeModpackId: modpack.id
      })),

      removeModpack: id => set(state => {
        const nextModpacks = state.modpacks.filter(m => m.id !== id)
        let nextActiveId = state.activeModpackId
        if (nextActiveId === id) {
          nextActiveId = nextModpacks[0]?.id ?? null
        }
        return { 
          modpacks: nextModpacks, 
          activeModpackId: nextActiveId,
          onboardingComplete: nextModpacks.length > 0
        }
      }),

      selectModpack: id => set({ activeModpackId: id, updateStatus: { state: 'idle' } }),

      completeOnboarding: modpack =>
        set(state => ({ 
          modpacks: [...state.modpacks, modpack], 
          activeModpackId: modpack.id,
          onboardingComplete: true 
        })),

      resetOnboarding: () =>
        set({
          modpacks: [],
          activeModpackId: null,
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
        modpacks: state.modpacks,
        activeModpackId: state.activeModpackId,
        onboardingComplete: state.onboardingComplete,
        serverSyncSettings: state.serverSyncSettings,
      }),
    },
  ),
)
