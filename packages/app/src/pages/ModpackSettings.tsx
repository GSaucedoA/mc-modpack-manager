import { useState, useEffect } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
import { useLauncherStore } from '../features/launcher/store'
import { useLauncher } from '../features/launcher/hooks/useLauncher'
import Button from '../shared/components/Button'

export default function ModpackSettings() {
  const { t } = useI18n()
  const { currentModpack, setCurrentModpack } = useModpackStore()
  const { detected } = useLauncherStore()
  const { detectLaunchers } = useLauncher()
  
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [backupPath, setBackupPath] = useState<string | null>(null)

  useEffect(() => {
    detectLaunchers()
  }, [])

  const handleSelectLauncher = (launcherId: string) => {
    if (!currentModpack) return
    setCurrentModpack({ ...currentModpack, launcherId })
  }

  const handleCreateBackup = async () => {
    if (!currentModpack) return
    setIsBackingUp(true)
    setBackupPath(null)
    try {
      const path = await window.api.system.createBackup(currentModpack.instancePath)
      setBackupPath(path)
    } catch (error) {
      alert('Error al crear el backup')
    } finally {
      setIsBackingUp(false)
    }
  }

  const handleRescan = async () => {
    if (!currentModpack) return
    setIsBackingUp(true) // Reutilizamos estado visual de carga
    try {
      const manifest = await window.api.modpack.scanLocalInstance(currentModpack.instancePath)
      useAdminStore.getState().setDraftManifest(manifest)
      alert('Se han detectado ' + manifest.mods.length + ' mods en la carpeta local.')
    } catch (error) {
      alert('Error al escanear la carpeta local.')
    } finally {
      setIsBackingUp(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-8 py-8 animate-fade-in">
      <h1 className="text-2xl font-bold text-default mb-8">{t('modpackSettings.title')}</h1>

      {currentModpack ? (
        <div className="space-y-6">
          {/* Info del modpack */}
          <div className="rounded-xl border border-border bg-surface divide-y divide-border">
            <div className="p-4">
              <div className="text-xs text-muted mb-1">Nombre</div>
              <div className="text-sm font-medium text-default">{currentModpack.name}</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-muted mb-1">Ruta de la instancia</div>
              <div className="text-sm font-mono text-default break-all">{currentModpack.instancePath}</div>
            </div>
          </div>

          {/* Selector de Launcher (Específico por Pack) */}
          <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
            <div>
              <div className="text-sm font-medium text-default">Launcher para este Pack</div>
              <div className="text-xs text-muted mt-0.5">Selecciona con qué launcher quieres abrir este modpack</div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {detected.map(launcher => (
                <button
                  key={launcher.id}
                  onClick={() => handleSelectLauncher(launcher.id)}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                    currentModpack.launcherId === launcher.id
                      ? 'border-accent bg-accent/5'
                      : 'border-border bg-surface-2 hover:border-accent/40'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${currentModpack.launcherId === launcher.id ? 'border-accent' : 'border-muted'}`}>
                    {currentModpack.launcherId === launcher.id && <div className="w-2 h-2 rounded-full bg-accent" />}
                  </div>
                  <div className="min-w-0 text-left">
                    <div className="text-xs font-bold text-default truncate">{launcher.displayName}</div>
                    <div className="text-[10px] text-muted truncate">{launcher.id}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Gestión de Archivos */}
          <div className="rounded-xl border border-border bg-surface p-4 space-y-6 divide-y divide-border">
            <div className="flex items-start justify-between gap-6 pb-4">
              <div className="flex-1">
                <div className="text-sm font-bold text-default">Sincronización Local</div>
                <div className="text-xs text-muted mt-0.5 leading-relaxed">
                  Escanea tu carpeta de Minecraft para detectar mods añadidos o eliminados manualmente.
                </div>
              </div>
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={handleRescan}
                disabled={isBackingUp}
              >
                Buscar cambios...
              </Button>
            </div>

            <div className="flex items-start justify-between gap-6 pt-6">
              <div className="flex-1">
                <div className="text-sm font-bold text-default">Backup de Seguridad</div>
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
