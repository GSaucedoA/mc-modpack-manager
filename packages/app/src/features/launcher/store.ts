import { create } from 'zustand'

export interface DetectedLauncher {
  id: string
  displayName: string
  installPath: string
}

interface LauncherStore {
  /** Launchers detectados en el sistema */
  detected: DetectedLauncher[]
  setDetected: (launchers: DetectedLauncher[]) => void
}

export const useLauncherStore = create<LauncherStore>((set) => ({
  detected: [],
  setDetected: (launchers) => set({ detected: launchers }),
}))
