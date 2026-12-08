import type { AccountSession } from '../entities/Account'
import type { LaunchSettings } from '../entities/LaunchSettings'

export interface LaunchRequest {
  /** Carpeta de la instancia: mods, config, saves, logs */
  instancePath: string
  /** Id de la versión instalada a lanzar (ej. "neoforge-21.1.77") */
  versionId: string
  session: AccountSession
  javaPath: string
  settings: LaunchSettings
  /** Dirección "host[:puerto]" para entrar directo al servidor al arrancar */
  quickPlayServer?: string
  /** Si es true, el proceso del juego sobrevive aunque la app se cierre */
  detached?: boolean
}

export interface GameProcess {
  readonly pid: number
  onExit(callback: (code: number | null) => void): void
  onLog(callback: (line: string) => void): void
}

export interface GameLauncher {
  launch(request: LaunchRequest): Promise<GameProcess>
}
