import Button from '../../../shared/components/Button'
import type { FoundModpack, FoundModpacksState } from '../hooks/useFoundModpacks'

/** Packs que el usuario ya administra en GitHub, para abrir uno en lugar de crear otro. */
export default function FoundModpacksList({ result, onOpen }: {
  result: FoundModpacksState
  onOpen: (pack: FoundModpack) => void
}) {
  if (result.state === 'idle') return null

  if (result.state === 'searching') {
    return <p className="text-sm text-muted">Buscando tus modpacks en GitHub…</p>
  }

  if (result.state === 'error') {
    return (
      <p className="text-xs text-muted">
        No se pudieron buscar tus modpacks ({result.message}). Puedes crear uno nuevo igualmente.
      </p>
    )
  }

  if (result.packs.length === 0) {
    return <p className="text-sm text-muted">No encontramos modpacks en tu cuenta de GitHub.</p>
  }

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium text-default">Tus modpacks</div>
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {result.packs.map(pack => (
          <li key={`${pack.owner}/${pack.repo}`} className="flex items-center justify-between gap-4 p-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-default truncate">{pack.repo}</div>
              <div className="text-xs text-muted">
                {pack.owner} · {pack.latestVersion ? `v${pack.latestVersion}` : 'sin versiones publicadas'}
                {pack.private ? ' · privado' : ''}
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => onOpen(pack)}>Usar este</Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
