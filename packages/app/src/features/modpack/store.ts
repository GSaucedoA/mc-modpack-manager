import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Modpack } from '@mc-modpack-manager/shared'

interface ModpackStore {
  currentModpack: Modpack | null
  onboardingComplete: boolean
  setCurrentModpack: (modpack: Modpack | null) => void
  completeOnboarding: (modpack: Modpack) => void
  resetOnboarding: () => void
}

export const useModpackStore = create<ModpackStore>()(
  persist(
    set => ({
      currentModpack: null,
      onboardingComplete: false,
      setCurrentModpack: modpack => set({ currentModpack: modpack }),
      completeOnboarding: modpack =>
        set({ currentModpack: modpack, onboardingComplete: true }),
      resetOnboarding: () =>
        set({ currentModpack: null, onboardingComplete: false }),
    }),
    { name: 'modpack-store' },
  ),
)
