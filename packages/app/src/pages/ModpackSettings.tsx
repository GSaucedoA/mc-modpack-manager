import { useState } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
import Button from '../shared/components/Button'

export default function ModpackSettings() {
  const { t } = useI18n()
  const modpack = useModpackStore(s => s.currentModpack)
  const reset = useModpackStore(s => s.resetOnboarding)
  
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [backupPath, setBackupPath] = useState<string | null>(null)

  const handleCreateBackup = async () => {
    if (!modpack) return
    setIsBackingUp(true)
    setBackupPath(null)
    try {
      const path = await window.api.system.createBackup(modpack.instancePath)
      setBackupPath(path)
    } catch (error) {
      alert('Error al crear el backup')
    } finally {
      setIsBackingUp(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-8 py-8">
      <h1 className="text-2xl font-bold text-white mb-8">{t('modpackSettings.title')}</h1>

      {modpack ? (
        <div className="space-y-6">
          {/* Info del modpack */}
          <div className="rounded-xl border border-border bg-surface divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <div>
                <div className="text-xs text-muted mb-1">Nombre</div>
                <div className="text-sm font-medium text-white">{modpack.name}</div>
              </div>
            </div>
            <div className="flex items-center justify-between p-4">
              <div>
                <div className="text-xs text-muted mb-1">{t('modpackSettings.repoUrl')}</div>
                <div className="text-sm font-mono text-white">
                  github.com/{modpack.repoOwner}/{modpack.repoName}
                </div>
              </div>
              <a
                href={`https://github.com/${modpack.repoOwner}/${modpack.repoName}`}
                target="_blank"
                rel="noreferrer"
                className="text-muted hover:text-white transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>
            </div>
            <div className="p-4">
              <div className="text-xs text-muted mb-1">Ruta de la instancia</div>
              <div className="text-sm font-mono text-white break-all">{modpack.instancePath}</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-muted mb-1">Versión instalada</div>
              <div className="text-sm font-mono text-white">{modpack.currentPackVersion}</div>
            </div>
          </div>

          {/* Gestión de Archivos */}
          <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1">
                <div className="text-sm font-medium text-white">Backup de Seguridad</div>
                <div className="text-xs text-muted mt-0.5 leading-relaxed">
                  Crea una copia comprimida de toda la carpeta de la instancia (mundos, opciones, capturas, etc).
                </div>
              </div>
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={handleCreateBackup}
                disabled={isBackingUp}
              >
                {isBackingUp ? 'Creando...' : 'Crear Backup...'}
              </Button>
            </div>
            {backupPath && (
              <div className="p-3 rounded-lg bg-accent/10 border border-accent/20 text-accent text-xs break-all font-mono">
                Backup guardado en: {backupPath}
              </div>
            )}
          </div>

          {/* Zona de peligro */}
          <div className="rounded-xl border border-danger/30 bg-danger/5 p-4 space-y-3">
            <div className="text-sm font-medium text-danger">Zona de peligro</div>
            <div className="text-xs text-muted leading-relaxed">
              Desconectar el modpack eliminará la configuración local. Los archivos en disco no se borran.
            </div>
            <Button variant="danger" size="sm" onClick={reset}>
              {t('modpackSettings.disconnect')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
          <div className="w-12 h-12 rounded-full bg-surface-2 border border-border flex items-center justify-center">
            <svg className="w-6 h-6 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          </div>
          <p className="text-muted text-sm">{t('home.noModpackConfigured')}</p>
        </div>
      )}
    </div>
  )
}
