import { useState } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
import Button from '../shared/components/Button'

type UpdateStatus = 'up-to-date' | 'update-available' | 'checking' | 'offline'

// ─── Badge de estado de conexión ──────────────────────────────────────────────

function ConnectionBadge({ online }: { online: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full border ${
      online
        ? 'bg-accent/10 border-accent/20 text-accent'
        : 'bg-danger/10 border-danger/20 text-danger'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-accent animate-pulse' : 'bg-danger'}`} />
      {online ? 'Conectado' : 'Sin conexión'}
    </span>
  )
}

// ─── Card de versión ──────────────────────────────────────────────────────────

function VersionCard({
  label,
  version,
  highlight = false,
}: {
  label: string
  version: string
  highlight?: boolean
}) {
  return (
    <div className={`flex-1 p-4 rounded-xl border ${highlight ? 'border-accent/30 bg-accent/5' : 'border-border bg-surface'}`}>
      <div className="text-xs text-muted mb-1">{label}</div>
      <div className={`text-lg font-bold font-mono ${highlight ? 'text-accent' : 'text-white'}`}>
        {version}
      </div>
    </div>
  )
}

export default function Home() {
  const { t } = useI18n()
  const modpack = useModpackStore(s => s.currentModpack)

  // Estado mockeado para Phase 2
  const [status] = useState<UpdateStatus>('up-to-date')
  const [isOnline] = useState(true)

  const hasUpdate = status === 'update-available'

  const statusLabel = {
    'up-to-date': t('home.upToDate'),
    'update-available': t('home.updateAvailable'),
    'checking': t('home.checkingUpdates'),
    'offline': t('home.noConnection'),
  }[status]

  return (
    <div className="h-full flex flex-col">
      {/* Banner offline */}
      {!isOnline && (
        <div className="flex items-center gap-3 px-6 py-3 bg-warning/10 border-b border-warning/20 text-warning text-sm">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" />
          </svg>
          {t('home.noConnection')}
          <button className="ml-auto text-xs underline underline-offset-2 hover:no-underline">
            {t('home.retryButton')}
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center px-8 py-12 gap-8">
        {/* Nombre del modpack y estado */}
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <ConnectionBadge online={isOnline} />
          </div>
          <h1 className="text-4xl font-bold text-white">
            {modpack?.name ?? t('home.noModpackConfigured')}
          </h1>
          {modpack && (
            <p className="text-muted text-sm">
              {modpack.repoOwner}/{modpack.repoName}
            </p>
          )}
        </div>

        {/* Versiones */}
        {modpack && (
          <div className="flex gap-3 w-full max-w-xs">
            <VersionCard
              label={t('home.currentVersion')}
              version={modpack.currentPackVersion}
            />
            {hasUpdate && (
              <VersionCard
                label={t('home.latestVersion')}
                version="1.2.0"
                highlight
              />
            )}
          </div>
        )}

        {/* Estado de actualización */}
        <div className="text-sm text-muted">{statusLabel}</div>

        {/* Botón principal */}
        <div className="flex flex-col items-center gap-3">
          {hasUpdate ? (
            <Button variant="primary" size="lg" className="min-w-48 text-base">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              {t('home.updateButton')}
            </Button>
          ) : (
            <Button variant="primary" size="lg" className="min-w-48 text-base" disabled={!modpack}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
              </svg>
              {t('home.playButton')}
            </Button>
          )}

          {hasUpdate && (
            <p className="text-xs text-muted">Debes actualizar antes de poder jugar</p>
          )}
        </div>
      </div>
    </div>
  )
}
