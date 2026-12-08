import type { AfterLaunchAction, JavaMode } from '@mc-modpack-manager/shared'
import { useGameStore } from '../store'

const MEMORY_MIN_GB = 2
const MEMORY_MAX_GB = 16
const MB_PER_GB = 1024

const AFTER_LAUNCH_OPTIONS: Array<{ value: AfterLaunchAction; label: string }> = [
  { value: 'minimize', label: 'Minimizar la app' },
  { value: 'close', label: 'Cerrar la app' },
  { value: 'none', label: 'No hacer nada' },
]

const JAVA_OPTIONS: Array<{ value: JavaMode; label: string }> = [
  { value: 'auto', label: 'Automático (recomendado)' },
  { value: 'system', label: 'Java del sistema' },
]

const fieldClass =
  'px-3 py-2 rounded-lg bg-surface-2 border border-border text-default text-sm focus:outline-none focus:ring-2 focus:ring-accent'

export default function GameSettingsSection() {
  const settings = useGameStore(s => s.settings)
  const joinServer = useGameStore(s => s.joinServer)
  const updateSettings = useGameStore(s => s.updateSettings)
  const setJoinServer = useGameStore(s => s.setJoinServer)
  const setSystemJavaPath = useGameStore(s => s.setSystemJavaPath)

  const memoryGb = Math.round(settings.maxMemoryMb / MB_PER_GB)

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-5">
      <label className="block space-y-2">
        <span className="flex justify-between text-sm font-semibold text-default">
          Memoria para Minecraft
          <span className="text-accent font-bold">{memoryGb} GB</span>
        </span>
        <input
          type="range"
          min={MEMORY_MIN_GB}
          max={MEMORY_MAX_GB}
          value={memoryGb}
          onChange={e => updateSettings({ maxMemoryMb: Number(e.target.value) * MB_PER_GB })}
          className="w-full accent-accent"
        />
        <span className="block text-xs text-muted">Para packs grandes se recomiendan entre 6 y 8 GB.</span>
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="space-y-1.5">
          <span className="block text-sm font-semibold text-default">Java</span>
          <select
            value={settings.javaMode}
            onChange={e => updateSettings({ javaMode: e.target.value as JavaMode })}
            className={`w-full ${fieldClass}`}
          >
            {JAVA_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="block text-sm font-semibold text-default">Al abrir el juego</span>
          <select
            value={settings.afterLaunch}
            onChange={e => updateSettings({ afterLaunch: e.target.value as AfterLaunchAction })}
            className={`w-full ${fieldClass}`}
          >
            {AFTER_LAUNCH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      </div>

      {settings.javaMode === 'system' && (
        <label className="block space-y-1.5">
          <span className="block text-sm font-semibold text-default">Ejecutable de Java</span>
          <input
            value={settings.systemJavaPath ?? ''}
            onChange={e => setSystemJavaPath(e.target.value || null)}
            placeholder="Vacío: se usa el java del PATH"
            className={`w-full font-mono ${fieldClass}`}
          />
        </label>
      )}

      <label className="flex items-center gap-3 text-sm text-default">
        <input
          type="checkbox"
          checked={joinServer}
          onChange={e => setJoinServer(e.target.checked)}
          className="w-4 h-4 accent-accent"
        />
        Entrar directo al servidor del pack al pulsar Jugar
      </label>
    </div>
  )
}
