import { useEffect, useState } from 'react'
import type { ModLoaderVersion } from '@mc-modpack-manager/shared'
import { VANILLA_LOADER_ID, type GameTargetValue, type GameVersionInfo, type LoaderInfo } from '../types'

interface Props {
  value: GameTargetValue
  onChange: (value: GameTargetValue) => void
}

const fieldClass =
  'w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-default text-sm focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50'

/** Elige versión de Minecraft, loader y versión del loader con datos reales de Mojang y del loader. */
export default function GameVersionPicker({ value, onChange }: Props) {
  const [loaders, setLoaders] = useState<LoaderInfo[]>([])
  const [includeSnapshots, setIncludeSnapshots] = useState(false)
  const gameVersions = useGameVersions(value.loader.id, includeSnapshots)
  const loaderVersions = useLoaderVersions(value.loader.id, value.gameVersion)
  const isVanilla = value.loader.id === VANILLA_LOADER_ID

  useEffect(() => {
    window.api.versions.listLoaders().then(setLoaders).catch(() => setLoaders([]))
  }, [])

  // Sin versión elegida (pack nuevo): la release más reciente que soporta el loader
  useEffect(() => {
    const latest = gameVersions.list[0]
    if (!value.gameVersion && latest) onChange({ ...value, gameVersion: latest.id })
  }, [gameVersions.list, value, onChange])

  // Al cambiar de versión de Minecraft, la versión del loader anterior deja de servir
  useEffect(() => {
    if (isVanilla || loaderVersions.loading || loaderVersions.list.length === 0) return
    if (loaderVersions.list.some(v => v.loaderVersion === value.loader.version)) return
    const recommended = loaderVersions.list.find(v => v.stable) ?? loaderVersions.list[0]
    if (recommended) onChange({ ...value, loader: { ...value.loader, version: recommended.loaderVersion } })
  }, [isVanilla, loaderVersions, value, onChange])

  const changeLoader = (loaderId: string): void =>
    onChange({ ...value, loader: { id: loaderId, version: '' } })
  const changeGameVersion = (gameVersion: string): void =>
    onChange({ ...value, gameVersion, loader: { ...value.loader, version: isVanilla ? '' : value.loader.version } })

  const gameOptions = withCurrent(gameVersions.list.map(v => v.id), value.gameVersion)
  const recommendedLoader = loaderVersions.list.find(v => v.stable)?.loaderVersion

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-4">
        <label className="space-y-1.5">
          <span className="block text-xs font-semibold text-muted">Loader</span>
          <select value={value.loader.id} onChange={e => changeLoader(e.target.value)} className={fieldClass}>
            {withCurrent(loaders.map(l => l.id), value.loader.id).map(id => (
              <option key={id} value={id}>{loaders.find(l => l.id === id)?.displayName ?? id}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="block text-xs font-semibold text-muted">Minecraft</span>
          <select
            value={value.gameVersion}
            onChange={e => changeGameVersion(e.target.value)}
            disabled={gameVersions.loading && gameOptions.length === 0}
            className={fieldClass}
          >
            {gameOptions.length === 0 && <option value="">{gameVersions.loading ? 'Cargando…' : 'Sin versiones'}</option>}
            {gameOptions.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="block text-xs font-semibold text-muted">Versión del loader</span>
          <select
            value={value.loader.version}
            onChange={e => onChange({ ...value, loader: { ...value.loader, version: e.target.value } })}
            disabled={isVanilla || loaderVersions.list.length === 0}
            className={fieldClass}
          >
            {isVanilla && <option value="">No aplica</option>}
            {!isVanilla && loaderVersions.list.length === 0 && (
              <option value="">{loaderVersions.loading ? 'Cargando…' : 'Sin versiones para esta versión'}</option>
            )}
            {!isVanilla && loaderVersions.list.map(v => (
              <option key={v.loaderVersion} value={v.loaderVersion}>{loaderVersionLabel(v, recommendedLoader)}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-xs text-muted">
          <input
            type="checkbox"
            checked={includeSnapshots}
            onChange={e => setIncludeSnapshots(e.target.checked)}
            className="w-3.5 h-3.5 accent-accent"
          />
          Mostrar snapshots
        </label>
        {(gameVersions.error || loaderVersions.error) && (
          <span className="text-xs text-danger">No se pudieron cargar las versiones. Revisa tu conexión.</span>
        )}
      </div>
    </div>
  )
}

function loaderVersionLabel(version: ModLoaderVersion, recommended: string | undefined): string {
  if (version.loaderVersion === recommended) return `${version.loaderVersion} (recomendada)`
  return version.stable ? version.loaderVersion : `${version.loaderVersion} (beta)`
}

/** Mantiene visible el valor actual aunque no esté en la lista (ej. una versión vieja ya publicada). */
function withCurrent(options: string[], current: string): string[] {
  return current && !options.includes(current) ? [current, ...options] : options
}

interface AsyncList<T> {
  list: T[]
  loading: boolean
  error: boolean
}

function useGameVersions(loaderId: string, includeSnapshots: boolean): AsyncList<GameVersionInfo> {
  return useAsyncList(() => window.api.versions.listGame({ loaderId, includeSnapshots }), [loaderId, includeSnapshots])
}

function useLoaderVersions(loaderId: string, gameVersion: string): AsyncList<ModLoaderVersion> {
  return useAsyncList(
    () => (gameVersion && loaderId !== VANILLA_LOADER_ID
      ? window.api.versions.listLoaderVersions({ loaderId, gameVersion })
      : Promise.resolve([])),
    [loaderId, gameVersion],
  )
}

function useAsyncList<T>(load: () => Promise<T[]>, deps: unknown[]): AsyncList<T> {
  const [state, setState] = useState<AsyncList<T>>({ list: [], loading: true, error: false })

  useEffect(() => {
    let cancelled = false
    setState(prev => ({ ...prev, loading: true, error: false }))
    load()
      .then(list => { if (!cancelled) setState({ list, loading: false, error: false }) })
      .catch(() => { if (!cancelled) setState({ list: [], loading: false, error: true }) })
    return () => { cancelled = true }
    // `load` es una función nueva en cada render: se recarga solo cuando cambian sus entradas
  }, deps)

  return state
}
