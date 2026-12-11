// Espejo de los tipos de electron/ipc/types.ts: el renderer no puede importar desde electron/
import type { LaunchSettings } from '@mc-modpack-manager/shared'

export type GameLaunchStage = 'minecraft' | 'java' | 'loader' | 'libraries' | 'account' | 'launching'

export type LaunchGameErrorCode =
  | 'pack-not-installed'
  | 'loader-unsupported'
  | 'account-required'
  | 'account-not-verified'
  | 'account-error'
  | 'already-running'
  | 'java-unavailable'
  | 'unknown'

export interface LaunchGameParams {
  instancePath: string
  settings: LaunchSettings
  joinServer: boolean
}

export type LaunchGameResult =
  | { ok: true; pid: number }
  | { ok: false; code: LaunchGameErrorCode; message: string }

export interface GameStageEvent {
  instancePath: string
  stage: GameLaunchStage
}

export interface GameLogEvent {
  instancePath: string
  lines: string[]
}

export interface GameExitEvent {
  instancePath: string
  code: number | null
  lastLines: string[]
}

export interface GameApi {
  launch: (params: LaunchGameParams) => Promise<LaunchGameResult>
  onStage: (callback: (event: GameStageEvent) => void) => () => void
  onLog: (callback: (event: GameLogEvent) => void) => () => void
  onExit: (callback: (event: GameExitEvent) => void) => () => void
}
