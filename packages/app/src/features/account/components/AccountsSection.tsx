import { useState } from 'react'
import Button from '../../../shared/components/Button'
import { useAccounts } from '../hooks/useAccounts'
import type { AccountSummary } from '../types'

export default function AccountsSection() {
  const { overview, busy, error, clearError, loginMicrosoft, addOffline, setActive, remove } = useAccounts()
  const [offlineName, setOfflineName] = useState('')

  const handleAddOffline = async (): Promise<void> => {
    if (await addOffline(offlineName.trim())) setOfflineName('')
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-sm font-bold text-default">Cuenta de Microsoft</div>
          <div className="text-xs text-muted mt-0.5">
            La de Minecraft: Java Edition. Se abre la página oficial de Microsoft; la app nunca ve tu contraseña.
          </div>
        </div>
        <Button variant="primary" size="sm" onClick={loginMicrosoft} disabled={busy}>
          {busy ? 'Esperando al navegador…' : 'Iniciar sesión'}
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-start justify-between gap-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-xs text-default">
          <span>{error}</span>
          <button onClick={clearError} className="text-muted hover:text-default" aria-label="Cerrar aviso">✕</button>
        </div>
      )}

      {overview.accounts.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {overview.accounts.map(account => (
            <AccountRow
              key={account.id}
              account={account}
              active={account.id === overview.activeAccountId}
              disabled={busy}
              onActivate={() => setActive(account.id)}
              onRemove={() => remove(account.id)}
            />
          ))}
        </ul>
      )}

      <div className="pt-2 border-t border-border space-y-2">
        <div className="text-sm font-semibold text-default">Jugar sin conexión</div>
        {overview.offlineUnlocked ? (
          <div className="flex gap-2">
            <input
              value={offlineName}
              onChange={e => setOfflineName(e.target.value)}
              placeholder="Nombre en el juego"
              maxLength={16}
              className="flex-1 px-3 py-2 rounded-lg bg-surface-2 border border-border text-default text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button variant="secondary" size="sm" onClick={handleAddOffline} disabled={busy || offlineName.trim().length < 3}>
              Agregar
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted">
            Se activa después de iniciar sesión una vez con una cuenta de Microsoft que tenga Minecraft.
          </p>
        )}
      </div>
    </div>
  )
}

function AccountRow({ account, active, disabled, onActivate, onRemove }: {
  account: AccountSummary
  active: boolean
  disabled: boolean
  onActivate: () => void
  onRemove: () => void
}) {
  return (
    <li className="flex items-center justify-between gap-4 p-3">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-default truncate">{account.username}</div>
        <div className="text-xs text-muted">
          {account.type === 'microsoft' ? 'Microsoft' : 'Sin conexión'}
          {active && <span className="text-accent font-semibold"> · en uso</span>}
        </div>
      </div>
      <div className="flex gap-2 shrink-0">
        {!active && <Button variant="secondary" size="sm" onClick={onActivate} disabled={disabled}>Usar</Button>}
        <Button variant="ghost" size="sm" onClick={onRemove} disabled={disabled}>Quitar</Button>
      </div>
    </li>
  )
}
