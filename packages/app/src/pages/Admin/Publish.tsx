import { useState } from 'react'
import { useAdminStore } from '../../features/admin/store'
import { useModpackStore } from '../../features/modpack/store'
import Button from '../../shared/components/Button'

export default function Publish() {
  const { draftManifest, isPublishing, setPublishing } = useAdminStore()
  const { currentModpack, curseForgeApiKey, serverSyncSettings, applyUpdate } = useModpackStore()

  const [tag, setTag] = useState('')
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [syncServer, setSyncServer] = useState(false)
  const [publishStatus, setPublishStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handlePublish = async () => {
    if (!draftManifest || !currentModpack) return
    
    setError(null)
    setPublishing(true)
    setPublishStatus('Preparando manifest y calculando hashes...')

    try {
      // 1. Publicar Release en GitHub
      await window.api.admin.publishRelease({
        owner: currentModpack.repoOwner,
        repo: currentModpack.repoName,
        tag: tag,
        name: name,
        body: body,
        manifest: {
          ...draftManifest,
          packVersion: tag,
        },
        curseForgeApiKey: curseForgeApiKey ?? undefined
      })

      // 2. Opcional: Generar y Sincronizar Mods de Servidor
      if (syncServer && serverSyncSettings) {
        setPublishStatus('Generando ZIP de mods para el servidor...')
        const zipPath = await window.api.admin.generateServerMods({
          manifest: { ...draftManifest, packVersion: tag },
          curseForgeApiKey: curseForgeApiKey ?? undefined
        })

        setPublishStatus('Subiendo a Pelican y reiniciando servidor...')
        await window.api.admin.syncToServer({
          zipPath,
          serverUrl: serverSyncSettings.baseUrl,
          apiKey: serverSyncSettings.apiKey,
          serverId: serverSyncSettings.serverId
        })
      }

      // Actualizar la versión local para que coincida con lo publicado
      applyUpdate(tag)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al publicar')
    } finally {
      setPublishing(false)
      setPublishStatus(null)
    }
  }

  if (success) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-6 animate-fade-in">
        <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
           <svg className="w-8 h-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
             <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
           </svg>
        </div>
        <h1 className="text-2xl font-bold text-default">¡Publicación Exitosa!</h1>
        <p className="text-muted text-sm">La release <span className="font-bold text-accent">{tag}</span> ha sido publicada en GitHub.</p>
        <div className="pt-4">
          <Button variant="primary" onClick={() => setSuccess(false)}>Nueva Publicación</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-default">Publicar Release</h1>
        <p className="text-muted text-sm mt-1">Sube la versión actual del borrador a GitHub</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-default">Tag de Versión</label>
          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="ej: 1.0.1"
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-default">Nombre de la Release</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ej: Update de Primavera"
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-default">Descripción (Markdown)</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            placeholder="Describe los cambios..."
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all resize-none"
          />
        </div>

        {serverSyncSettings && (
          <div className="pt-2">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div 
                onClick={() => setSyncServer(!syncServer)}
                className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                  syncServer ? 'bg-accent border-accent' : 'border-border bg-surface group-hover:border-accent/50'
                }`}
              >
                {syncServer && (
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                )}
              </div>
              <span className="text-sm text-muted group-hover:text-default transition-colors">
                Sincronizar con servidor Pelican ({serverSyncSettings.serverId})
              </span>
            </label>
          </div>
        )}
      </div>

      {publishStatus && (
        <div className="flex items-center gap-3 text-sm text-accent animate-pulse">
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          {publishStatus}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-400/10 border border-red-400/20 text-red-400 text-xs">
          {error}
        </div>
      )}

      <div className="pt-4">
        <Button 
          variant="primary" 
          size="lg" 
          className="w-full font-bold"
          disabled={!tag || !name || isPublishing || !draftManifest}
          onClick={handlePublish}
        >
          {isPublishing ? 'Publicando...' : 'Publicar en GitHub'}
        </Button>
      </div>
    </div>
  )
}
