import { useEffect } from 'react'
import { useGameStore, type GameStatus } from '../store'
import type { GameLaunchStage } from '../types'

const IDLE: GameStatus = { state: 'idle' }

export const STAGE_LABELS: Record<GameLaunchStage, string> = {
  minecraft: 'Preparando Minecraft…',
  java: 'Preparando Java…',
  loader: 'Instalando el loader…',
  libraries: 'Descargando librerías…',
  account: 'Iniciando sesión…',
  launching: 'Abriendo el juego…',
}

/** Escucha los eventos del proceso del juego. Se monta una sola vez, en la raíz de la app. */
export function useGameEvents(): void {
  useEffect(() => {
    const { setStatus, appendLogs } = useGameStore.getState()
    const offStage = window.api.game.onStage(({ instancePath, stage }) =>
      setStatus(instancePath, { state: 'preparing', stage }),
    )
    const offLog = window.api.game.onLog(({ instancePath, lines }) => appendLogs(instancePath, lines))
    const offExit = window.api.game.onExit(({ instancePath, code, lastLines }) =>
      setStatus(instancePath, code === 0 || code === null ? IDLE : { state: 'crashed', code, lastLines }),
    )
    return () => {
      offStage()
      offLog()
      offExit()
    }
  }, [])
}

export function useGame(instancePath: string | undefined) {
  const status = useGameStore(s => (instancePath ? s.status[instancePath] : undefined)) ?? IDLE
  const busy = status.state === 'preparing' || status.state === 'running'

  const launch = async (): Promise<void> => {
    if (!instancePath || busy) return
    const { settings, joinServer, setStatus, clearLogs } = useGameStore.getState()
    clearLogs(instancePath)
    setStatus(instancePath, { state: 'preparing', stage: null })

    const result = await window.api.game.launch({ instancePath, settings, joinServer })
    setStatus(instancePath, result.ok ? { state: 'running', pid: result.pid } : { state: 'error', message: result.message })
  }

  const dismiss = (): void => {
    if (instancePath) useGameStore.getState().setStatus(instancePath, IDLE)
  }

  return { status, busy, launch, dismiss }
}
