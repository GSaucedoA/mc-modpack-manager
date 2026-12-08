import { useEffect, useState } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
import { useModpackUpdate } from '../features/modpack/hooks/useModpackUpdate'
import { useLauncher } from '../features/launcher/hooks/useLauncher'
import { useAppUpdateStore } from '../features/app-update/store'
import Button from '../shared/components/Button'

// Importamos los componentes de las pestañas
import ModList from './Admin/ModList'
import Publish from './Admin/Publish'
import ServerConfig from './Admin/ServerConfig'
import ModpackSettings from './ModpackSettings'

type TabId = 'mods' | 'publish' | 'server' | 'settings'

export default function Home() {
  const { t } = useI18n()
  const { currentModpack, githubPat } = useModpackStore()
  const { updateStatus, checkForUpdate } = useModpackUpdate()
  const { launching, launch } = useLauncher()
  const { status: appStatus, downloadAppUpdate, installAppUpdate, checkForAppUpdate } = useAppUpdateStore()
  
  const [activeTab, setActiveTab] = useState<TabId>('mods')
  const [javaInfo, setJavaInfo] = useState<{ version: number | null; valid: boolean } | null>(null)

  useEffect(() => {
    checkForAppUpdate()
    window.api.system.detectJava().then(setJavaInfo)
  }, [])

  if (!currentModpack) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
        <div className="w-20 h-20 rounded-3xl bg-surface-2 border border-border flex items-center justify-center text-muted">
          <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-default">Selecciona un modpack</h2>
        <p className="text-sm text-muted max-w-xs">Elige un pack de la lista lateral o crea uno nuevo para empezar a gestionar tus mods.</p>
      </div>
    )
  }

  const appUpdateRequired = updateStatus.state === 'app-update-required'

  const javaWarning = (() => {
    if (!javaInfo) return null
    if (!javaInfo.valid) return 'No se detectó Java en el sistema. Asegúrate de instalar Java 17 o 21.'
    
    const gameVersion = updateStatus.state === 'update-available' || updateStatus.state === 'up-to-date' 
      ? (updateStatus.state === 'update-available' ? updateStatus.manifest.gameVersion : null)
      : null

    if (gameVersion) {
      const parts = gameVersion.split('.').map(Number)
      const isNewer = parts[1] >= 20 && (parts[2] || 0) >= 5
      if (isNewer && javaInfo.version! < 21) return `Este modpack requiere Java 21. Tienes Java ${javaInfo.version}.`
      if (!isNewer && javaInfo.version! < 17) return `Este modpack requiere Java 17. Tienes Java ${javaInfo.version}.`
    } else {
      if (javaInfo.version && javaInfo.version < 17) return `Se recomienda Java 17 o superior para modpacks modernos. Tienes Java ${javaInfo.version}.`
    }
    return null
  })()

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden animate-fade-in">
      {/* 1. Header del Modpack */}
      <div className="px-8 py-6 border-b border-border bg-surface shrink-0">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center text-white shadow-lg shadow-accent/20">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-black text-default tracking-tight">{currentModpack.name}</h1>
                <span className="px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-[10px] font-bold text-accent uppercase">
                  {updateStatus.state === 'up-to-date' ? 'Al día' : 'Actualización disponible'}
                </span>
              </div>
              <div className="flex items-center gap-4 mt-1">
                <p className="text-xs text-muted font-mono uppercase tracking-tighter">
                  {currentModpack.repoOwner}/{currentModpack.repoName}
                </p>
                <div className="w-1 h-1 rounded-full bg-border" />
                <p className="text-xs text-muted">
                  Versión {currentModpack.currentPackVersion}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="primary"
              size="lg"
              className="px-8 h-12 rounded-xl shadow-lg shadow-accent/20"
              disabled={launching || !currentModpack?.launcherId || appUpdateRequired}
              onClick={launch}
            >
              {launching ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                </svg>
              )}
              {launching ? 'Abriendo...' : 'Jugar'}
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Barra de Pestañas (Tabs) */}
      <div className="px-8 bg-surface border-b border-border shrink-0">
        <div className="max-w-6xl mx-auto flex gap-8">
          <TabButton active={activeTab === 'mods'} onClick={() => setActiveTab('mods')}>Contenido</TabButton>
          {githubPat && (
            <>
              <TabButton active={activeTab === 'publish'} onClick={() => setActiveTab('publish')}>Publicar</TabButton>
              <TabButton active={activeTab === 'server'} onClick={() => setActiveTab('server')}>Servidor</TabButton>
            </>
          )}
          <TabButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')}>Ajustes</TabButton>
        </div>
      </div>

      {/* 3. Contenido Dinámico */}
      <div className="flex-1 overflow-y-auto bg-background/50">
        <div className="max-w-6xl mx-auto">
          {activeTab === 'mods' && <ModList />}
          {activeTab === 'publish' && <Publish />}
          {activeTab === 'server' && <ServerConfig />}
          {activeTab === 'settings' && <ModpackSettings />}
        </div>
      </div>

      {/* Banner de Java flotante al final */}
      {javaWarning && (
        <div className="bg-warning/10 border-t border-warning/20 px-8 py-2 text-xs text-center text-warning font-medium">
          ⚠️ {javaWarning} — <a href="https://adoptium.net/" target="_blank" rel="noreferrer" className="underline hover:no-underline">Descargar Java</a>
        </div>
      )}
    </div>
  )
}

function TabButton({ children, active, onClick }: { children: React.ReactNode, active: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`py-4 text-sm font-bold transition-all border-b-2 -mb-[2px] ${
        active 
          ? 'text-accent border-accent' 
          : 'text-muted border-transparent hover:text-default'
      }`}
    >
      {children}
    </button>
  )
}
