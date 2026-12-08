import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ManifestVersion, ManifestMod } from '@mc-modpack-manager/shared'

interface AdminStore {
  draftManifest: ManifestVersion | null
  selectedModId: string | null
  isPublishing: boolean

  setDraftManifest: (manifest: ManifestVersion | null) => void
  addMod: (mod: ManifestMod) => void
  updateMod: (versionId: string, mod: Partial<ManifestMod>) => void
  removeMod: (versionId: string) => void
  toggleModPin: (versionId: string) => void
  setSelectedModId: (id: string | null) => void
  setPublishing: (publishing: boolean) => void
}

export const useAdminStore = create<AdminStore>()(
  persist(
    (set) => ({
      draftManifest: null,
      selectedModId: null,
      isPublishing: false,

      setDraftManifest: (manifest) => set({ draftManifest: manifest }),

      addMod: (mod) =>
        set((state) => ({
          draftManifest: state.draftManifest
            ? { ...state.draftManifest, mods: [...state.draftManifest.mods, mod] }
            : null,
        })),

      updateMod: (versionId, partialMod) =>
        set((state) => ({
          draftManifest: state.draftManifest
            ? {
                ...state.draftManifest,
                mods: state.draftManifest.mods.map((m) =>
                  m.versionId === versionId ? { ...m, ...partialMod } : m
                ),
              }
            : null,
        })),

      removeMod: (versionId) =>
        set((state) => ({
          draftManifest: state.draftManifest
            ? {
                ...state.draftManifest,
                mods: state.draftManifest.mods.filter((m) => m.versionId !== versionId),
              }
            : null,
        })),

      toggleModPin: (versionId) =>
        set((state) => ({
          draftManifest: state.draftManifest
            ? {
                ...state.draftManifest,
                mods: state.draftManifest.mods.map((m) =>
                  m.versionId === versionId ? { ...m, pinned: !m.pinned } : m
                ),
              }
            : null,
        })),

      setSelectedModId: (id) => set({ selectedModId: id }),
      setPublishing: (publishing) => set({ isPublishing: publishing }),
    }),
    {
      name: 'admin-store',
      // No necesitamos partialize si queremos guardar todo (draftManifest, selectedModId)
    }
  )
)
