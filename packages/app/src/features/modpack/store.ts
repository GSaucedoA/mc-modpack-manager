import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Modpack, ManifestVersion } from '@mc-modpack-manager/shared'

export type UpdateStatus =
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
  currentModpack: Modpack | null
  onboardingComplete: boolean
  updateStatus: UpdateStatus
  githubPat: string | null
  curseForgeApiKey: string | null
  theme: 'light' | 'dark'
  serverSyncSettings?: {
    baseUrl: string
    apiKey: string
    serverId: string
  }

  setCurrentModpack: (modpack: Modpack | null) => void
  addModpack: (modpack: Modpack) => void
  removeModpack: (id: string) => void
  selectModpack: (id: string | null) => void
  completeOnboarding: (modpack: Modpack) => void
  resetOnboarding: () => void
  setUpdateStatus: (status: UpdateStatus) => void
  setGithubPat: (pat: string | null) => void
  setCurseForgeApiKey: (key: string | null) => void
  setTheme: (theme: 'light' | 'dark') => void
  setServerSyncSettings: (settings: { baseUrl: string; apiKey: string; serverId: string }) => void
  applyUpdate: (newVersion: string) => void
}

export const useModpackStore = create<ModpackStore>()(
  persist(
    (set) => ({
      modpacks: [],
      activeModpackId: null,
      currentModpack: null,
      onboardingComplete: false,
      updateStatus: { state: 'idle' },
      githubPat: null,
      curseForgeApiKey: null,
      theme: 'dark',

      setCurrentModpack: modpack => {
        set(state => {
          if (!modpack) return { activeModpackId: null, currentModpack: null }
          const exists = state.modpacks.find(m => m.id === modpack.id)
          const nextModpacks = exists 
            ? state.modpacks.map(m => m.id === modpack.id ? modpack : m)
            : [...state.modpacks, modpack]
          return { modpacks: nextModpacks, activeModpackId: modpack.id, currentModpack: modpack }
        })
      },

      addModpack: modpack => set(state => ({
        modpacks: [...state.modpacks, modpack],
        activeModpackId: modpack.id,
        currentModpack: modpack
      })),

      removeModpack: id => set(state => {
        const nextModpacks = state.modpacks.filter(m => m.id !== id)
        const nextActive = nextModpacks[0] ?? null
        return { 
          modpacks: nextModpacks, 
          activeModpackId: nextActive?.id ?? null,
          currentModpack: nextActive,
          onboardingComplete: nextModpacks.length > 0
        }
      }),

      selectModpack: id => set(state => {
        if (!id) return { activeModpackId: null, currentModpack: null, updateStatus: { state: 'idle' } }
        const selected = state.modpacks.find(m => m.id === id) ?? null
        return { activeModpackId: id, currentModpack: selected, updateStatus: { state: 'idle' } }
      }),

      completeOnboarding: modpack =>
        set(state => ({ 
          modpacks: [...state.modpacks, modpack], 
          activeModpackId: modpack.id,
          currentModpack: modpack,
          onboardingComplete: true 
        })),

      resetOnboarding: () =>
        set({
          modpacks: [],
          activeModpackId: null,
          currentModpack: null,
          onboardingComplete: false,
          updateStatus: { state: 'idle' },
        }),

      setUpdateStatus: status => set({ updateStatus: status }),
      setGithubPat: pat => set({ githubPat: pat }),
      setCurseForgeApiKey: key => set({ curseForgeApiKey: key }),
      setTheme: theme => set({ theme }),
      setServerSyncSettings: settings => set({ serverSyncSettings: settings }),

      applyUpdate: newVersion =>
        set(state => ({
          currentModpack: state.currentModpack
            ? { ...state.currentModpack, currentPackVersion: newVersion }
            : null,
          modpacks: state.modpacks.map(m => m.id === state.currentModpack?.id ? { ...m, currentPackVersion: newVersion } : m),
          updateStatus: { state: 'up-to-date', latestVersion: newVersion },
        })),
    }),
    {
      name: 'modpack-store',
      partialize: state => ({
        modpacks: state.modpacks,
        activeModpackId: state.activeModpackId,
        currentModpack: state.currentModpack,
        onboardingComplete: state.onboardingComplete,
        serverSyncSettings: state.serverSyncSettings,
        theme: state.theme,
        githubPat: state.githubPat, // Persistimos el PAT para que no desaparezca al refrescar
      }),
    },
  ),
)
