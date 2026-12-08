import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_LAUNCH_SETTINGS, type LaunchSettings } from '@mc-modpack-manager/shared'
import type { GameLaunchStage } from './types'

export type GameStatus =
  | { state: 'idle' }
  | { state: 'preparing'; stage: GameLaunchStage | null }
  | { state: 'running'; pid: number }
  | { state: 'crashed'; code: number | null; lastLines: string[] }
  | { state: 'error'; message: string }

const MAX_LOG_LINES = 500

interface GameStore {
  settings: LaunchSettings
  /** Entrar directo al servidor del pack al abrir el juego */
  joinServer: boolean
  /** Estado por instancia (clave: instancePath). No se persiste. */
  status: Record<string, GameStatus>
  logs: Record<string, string[]>

  updateSettings: (patch: Partial<LaunchSettings>) => void
  /** Vacío o null vuelve a usar el `java` del PATH */
  setSystemJavaPath: (path: string | null) => void
  setJoinServer: (value: boolean) => void
  setStatus: (instancePath: string, status: GameStatus) => void
  appendLogs: (instancePath: string, lines: string[]) => void
  clearLogs: (instancePath: string) => void
}

export const useGameStore = create<GameStore>()(
  persist(
    set => ({
      settings: DEFAULT_LAUNCH_SETTINGS,
      joinServer: true,
      status: {},
      logs: {},

      updateSettings: patch => set(state => ({ settings: { ...state.settings, ...patch } })),
      setSystemJavaPath: path =>
        set(state => {
          const settings = { ...state.settings }
          if (path) settings.systemJavaPath = path
          else delete settings.systemJavaPath
          return { settings }
        }),
      setJoinServer: value => set({ joinServer: value }),
      setStatus: (instancePath, status) =>
        set(state => ({ status: { ...state.status, [instancePath]: status } })),
      appendLogs: (instancePath, lines) =>
        set(state => ({
          logs: {
            ...state.logs,
            [instancePath]: [...(state.logs[instancePath] ?? []), ...lines].slice(-MAX_LOG_LINES),
          },
        })),
      clearLogs: instancePath => set(state => ({ logs: { ...state.logs, [instancePath]: [] } })),
    }),
    {
      name: 'game-store',
      partialize: state => ({ settings: state.settings, joinServer: state.joinServer }),
    },
  ),
)
