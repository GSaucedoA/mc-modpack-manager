import { useState } from 'react'
import { useAdminStore } from '../../features/admin/store'
import { useModpackStore } from '../../features/modpack/store'
import Button from '../../shared/components/Button'

export default function Publish() {
  const { draftManifest, isPublishing, setPublishing } = useAdminStore()
  const { currentModpack } = useModpackStore()

  const [tag, setTag] = useState('')
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handlePublish = async () => {
    if (!draftManifest || !currentModpack) return
    
    setError(null)
    setPublishing(true)

    try {
      await window.api.admin.publishRelease({
        manifest: {
          ...draftManifest,
          packVersion: tag, // Usar el tag como packVersion del manifest
        }
      })
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al publicar')
    } finally {
      setPublishing(false)
    }
  }

  if (success) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-6">
        <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
           <svg className="w-8 h-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
             <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
           </svg>
        </div>
        <h1 className="text-2xl font-bold text-white">¡Publicación Exitosa!</h1>
        <p className="text-muted text-sm">La release {tag} ha sido publicada en GitHub con el nuevo manifiesto.</p>
        <Button variant="primary" onClick={() => setSuccess(false)}>Nueva Publicación</Button>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Publicar Release</h1>
        <p className="text-muted text-sm mt-1">Sube la versión actual del borrador a GitHub</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-white">Tag de Versión</label>
          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="ej: 1.0.1"
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-white placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-white">Nombre de la Release</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ej: Update de Primavera"
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-white placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-white">Descripción (Markdown)</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            placeholder="Describe los cambios..."
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-white placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all resize-none"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-400/10 border border-red-400/20 text-red-400 text-xs">
          {error}
        </div>
      )}

      <div className="pt-4">
        <Button 
          variant="primary" 
          size="lg" 
          className="w-full"
          disabled={!tag || !name || isPublishing || !draftManifest}
          onClick={handlePublish}
        >
          {isPublishing ? 'Publicando...' : 'Publicar en GitHub'}
        </Button>
      </div>
    </div>
  )
}
