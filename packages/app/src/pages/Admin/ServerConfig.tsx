import { useState } from 'react'
import { useModpackStore } from '../../features/modpack/store'
import Button from '../../shared/components/Button'

export default function ServerConfig() {
  const { serverSyncSettings, setServerSyncSettings } = useModpackStore()

  const [baseUrl, setBaseUrl] = useState(serverSyncSettings?.baseUrl ?? '')
  const [apiKey, setApiKey] = useState(serverSyncSettings?.apiKey ?? '')
  const [serverId, setServerId] = useState(serverSyncSettings?.serverId ?? '')
  const [saveSuccess, setSaveSuccess] = useState(false)

  const handleSave = () => {
    setServerSyncSettings({ baseUrl, apiKey, serverId })
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-default">Configuración del Servidor</h1>
        <p className="text-muted text-sm mt-1">Conecta con Pelican o Pterodactyl para sincronizar mods automáticamente</p>
      </div>

      <div className="bg-surface border border-border rounded-xl p-6 space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-default">URL del Panel</label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://panel.mi-servidor.com"
              className="w-full px-3 py-2.5 rounded-lg bg-surface-2 border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-default">API Key (Client)</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="ptlc_..."
              className="w-full px-3 py-2.5 rounded-lg bg-surface-2 border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all font-mono"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-default">ID del Servidor</label>
            <input
              type="text"
              value={serverId}
              onChange={(e) => setServerId(e.target.value)}
              placeholder="ej: 1a2b3c4d"
              className="w-full px-3 py-2.5 rounded-lg bg-surface-2 border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all font-mono"
            />
          </div>
        </div>

        {saveSuccess && (
          <div className="p-3 rounded-lg bg-accent/10 border border-accent/20 text-accent text-xs">
            Configuración guardada correctamente.
          </div>
        )}

        <Button 
          variant="primary" 
          size="lg" 
          className="w-full"
          onClick={handleSave}
          disabled={!baseUrl || !apiKey || !serverId}
        >
          Guardar Configuración
        </Button>
      </div>
      
      <div className="bg-surface-2/50 border border-border border-dashed rounded-xl p-4 text-xs text-muted flex items-start gap-3">
        <svg className="w-5 h-5 flex-shrink-0 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
        </svg>
        <p>
          Necesitas una API Key de <strong>cliente</strong> con permisos para leer archivos y controlar la energía del servidor.
          El ID del servidor es el código alfanumérico que aparece en la URL del panel.
        </p>
      </div>
    </div>
  )
}
