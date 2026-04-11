import { useEffect } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
import { useModpackUpdate } from '../features/modpack/hooks/useModpackUpdate'
import { useLauncher } from '../features/launcher/hooks/useLauncher'
import { useAppUpdateStore } from '../features/app-update/store'
import Button from '../shared/components/Button'

// ─── Sub-componentes ──────────────────────────────────────────────────────────

function ConnectionBadge({ online }: { online: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
        online
          ? 'bg-accent/10 border-accent/20 text-accent'
          : 'bg-danger/10 border-danger/20 text-danger'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-accent animate-pulse' : 'bg-danger'}`}
      />
      {online ? 'Conectado' : 'Sin conexión'}
    </span>
  )
}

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
    <div
      className={`flex-1 p-4 rounded-xl border ${
        highlight ? 'border-accent/30 bg-accent/5' : 'border-border bg-surface'
      }`}
    >
      <div className="text-xs text-muted mb-1">{label}</div>
      <div className={`text-lg font-bold font-mono ${highlight ? 'text-accent' : 'text-white'}`}>
        {version}
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <svg
      className="w-4 h-4 animate-spin text-muted"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function Home() {
  const { t } = useI18n()
  const modpack = useModpackStore(s => s.currentModpack)
  const { updateStatus, checkForUpdate } = useModpackUpdate()
  const { selectedLauncherId, launching, launch } = useLauncher()
  const { status: appStatus, downloadAppUpdate, installAppUpdate, checkForAppUpdate } = useAppUpdateStore()
  const [javaInfo, setJavaInfo] = useState<{ version: number | null; valid: boolean } | null>(null)

  useEffect(() => {
    checkForAppUpdate()
    window.api.system.detectJava().then(setJavaInfo)
  }, [])

  const isOffline = updateStatus.state === 'offline'
  // ... rest of the code until javaStatus ...
  const javaWarning = (() => {
    if (!javaInfo) return null
    if (!javaInfo.valid) return 'No se detectó Java en el sistema. Asegúrate de instalar Java 17 o 21.'
    
    // Si tenemos el manifiesto, podemos ser más precisos
    const gameVersion = updateStatus.state === 'update-available' || updateStatus.state === 'up-to-date' 
      ? (updateStatus.state === 'update-available' ? updateStatus.manifest.gameVersion : null)
      : null

    if (gameVersion) {
      const isNewer = gameVersion.split('.').map(Number)[1] >= 20 && (gameVersion.split('.').map(Number)[2] || 0) >= 5
      if (isNewer && javaInfo.version! < 21) return `Este modpack requiere Java 21. Tienes Java ${javaInfo.version}.`
      if (!isNewer && javaInfo.version! < 17) return `Este modpack requiere Java 17. Tienes Java ${javaInfo.version}.`
    } else {
      // Fallback genérico para NeoForge
      if (javaInfo.version! < 17) return `Se recomienda Java 17 o superior para modpacks modernos. Tienes Java ${javaInfo.version}.`
    }
    return null
  })()
  const isChecking = updateStatus.state === 'checking'
  const hasUpdate = updateStatus.state === 'update-available'
  const isUpToDate = updateStatus.state === 'up-to-date'
  const hasError = updateStatus.state === 'error'
  const appUpdateRequired = updateStatus.state === 'app-update-required'

  const latestVersion =
    updateStatus.state === 'update-available' || updateStatus.state === 'up-to-date'
      ? updateStatus.latestVersion
      : null

  const statusLabel = (() => {
    switch (updateStatus.state) {
      case 'checking': return t('home.checkingUpdates')
      case 'up-to-date': return t('home.upToDate')
      case 'update-available': return t('home.updateAvailable')
      case 'offline': return t('home.noConnection')
      case 'app-update-required':
        return `La app debe actualizarse a v${updateStatus.minimumAppVersion} o superior`
      case 'error':
        return `Error: ${updateStatus.message}`
      default: return ''
    }
  })()

  return (
    <div className="h-full flex flex-col">
      {/* Banner offline */}
      {isOffline && (
        <div className="flex items-center gap-3 px-6 py-3 bg-warning/10 border-b border-warning/20 text-warning text-sm">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
              clipRule="evenodd"
            />
          </svg>
          {t('home.noConnection')}
          <button
            onClick={checkForUpdate}
            className="ml-auto text-xs underline underline-offset-2 hover:no-underline"
          >
            {t('home.retryButton')}
          </button>
        </div>
      )}

      {/* Banner app-update-required */}
      {appUpdateRequired && (
        <div className="flex items-center gap-3 px-6 py-3 bg-danger/10 border-b border-danger/20 text-danger text-sm">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
          </svg>
          <div className="flex-1">
            Actualiza MCModPackManager a la versión {updateStatus.minimumAppVersion} para poder jugar
          </div>
          {appStatus.state === 'idle' || appStatus.state === 'update-available' ? (
            <button
              onClick={downloadAppUpdate}
              className="px-3 py-1 bg-danger text-white rounded-md text-xs font-bold hover:bg-danger/80 transition-colors"
            >
              Actualizar ahora
            </button>
          ) : appStatus.state === 'downloading' ? (
            <span className="text-xs animate-pulse">Descargando...</span>
          ) : appStatus.state === 'ready-to-install' ? (
            <button
              onClick={installAppUpdate}
              className="px-3 py-1 bg-green-600 text-white rounded-md text-xs font-bold hover:bg-green-500 transition-colors"
            >
              Reiniciar para instalar
            </button>
          ) : null}
        </div>
      )}

      {/* Banner app-update-optional */}
      {appStatus.state === 'update-available' && !appUpdateRequired && (
        <div className="flex items-center gap-3 px-6 py-3 bg-accent/10 border-b border-accent/20 text-accent text-sm">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="flex-1">
            Hay una nueva versión disponible (v{appStatus.info.version})
          </div>
          <button
            onClick={downloadAppUpdate}
            className="text-xs underline underline-offset-2 hover:no-underline"
          >
            Descargar
          </button>
        </div>
      )}

      {/* Banner Java Warning */}
      {javaWarning && (
        <div className="flex items-center gap-3 px-6 py-3 bg-warning/10 border-b border-warning/20 text-warning text-sm">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
          </svg>
          <div className="flex-1 font-medium">{javaWarning}</div>
          <a 
            href="https://adoptium.net/" 
            target="_blank" 
            rel="noreferrer"
            className="text-xs underline hover:no-underline"
          >
            Descargar Java
          </a>
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center px-8 py-12 gap-8">
        {/* Cabecera */}
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <ConnectionBadge online={!isOffline} />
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

        {/* Cards de versión */}
        {modpack && (isUpToDate || hasUpdate) && latestVersion && (
          <div className="flex gap-3 w-full max-w-xs">
            <VersionCard label={t('home.currentVersion')} version={modpack.currentPackVersion} />
            {hasUpdate && (
              <VersionCard label={t('home.latestVersion')} version={latestVersion} highlight />
            )}
          </div>
        )}

        {/* Estado */}
        <div className="flex items-center gap-2 text-sm text-muted">
          {isChecking && <Spinner />}
          {statusLabel}
        </div>

        {/* CTA principal */}
        <div className="flex flex-col items-center gap-3">
          {hasUpdate ? (
            <>
              <Button variant="primary" size="lg" className="min-w-48 text-base">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                {t('home.updateButton')}
              </Button>
              <p className="text-xs text-muted">Debes actualizar antes de poder jugar</p>
            </>
          ) : (
            <>
              <Button
                variant="primary"
                size="lg"
                className="min-w-48 text-base"
                disabled={
                  !modpack ||
                  isChecking ||
                  isOffline ||
                  appUpdateRequired ||
                  hasError ||
                  !selectedLauncherId ||
                  launching
                }
                onClick={launch}
              >
                {launching ? (
                  <Spinner />
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                  </svg>
                )}
                {launching ? 'Abriendo...' : t('home.playButton')}
              </Button>
              {!selectedLauncherId && modpack && (
                <p className="text-xs text-muted">
                  Configura un launcher en Ajustes para poder jugar
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
