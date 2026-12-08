import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminStore } from '../../features/admin/store'
import { useModpackStore } from '../../features/modpack/store'
import Button from '../../shared/components/Button'
import type { ModSearchResult, ManifestMod } from '@mc-modpack-manager/shared'

export default function ModEditor() {
  const navigate = useNavigate()
  const { addMod, draftManifest } = useAdminStore()
  const { curseForgeApiKey } = useModpackStore()

  const [query, setQuery] = useState('')
  const [source, setSource] = useState<'curseforge' | 'modrinth'>('curseforge')
  const [results, setResults] = useState<ModSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async () => {
    if (!query || !draftManifest) return
    setIsSearching(true)
    setError(null)

    try {
      const res = await window.api.modSource.search({
        source,
        query,
        gameVersion: draftManifest.gameVersion,
        loader: draftManifest.loader.id,
        ...(source === 'curseforge' && curseForgeApiKey ? { curseForgeApiKey: curseForgeApiKey } : {}),
      })
      setResults(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al buscar mods')
    } finally {
      setIsSearching(false)
    }
  }

  const handleAddLatest = async (mod: ModSearchResult) => {
    if (!draftManifest) return
    setError(null)
    
    try {
      // Resolvemos la última versión compatible
      const version = await window.api.modSource.resolve({
        source,
        sourceId: mod.sourceId,
        versionId: 'latest',
        gameVersion: draftManifest.gameVersion,
        loader: draftManifest.loader.id,
        ...(source === 'curseforge' && curseForgeApiKey ? { curseForgeApiKey: curseForgeApiKey } : {}),
      })

      const manifestMod: ManifestMod = {
        filename: version.name,
        sourceId: mod.sourceId,
        versionId: version.versionId,
        source: source,
        side: 'both',
        sha256: version.sha256,
      }

      addMod(manifestMod)
      navigate('/admin/mods')
    } catch {
      setError('No se pudo encontrar una versión compatible para este mod.')
    }
  }

  const handleImportLocal = async () => {
    try {
      const filePath = await window.api.system.selectFile([{ name: 'Minecraft Mod', extensions: ['jar'] }])
      if (!filePath || !draftManifest) return

      const filename = filePath.split(/[\\/]/).pop() || 'mod.jar'
      const sha256 = await window.api.system.getFileHash(filePath)

      const manifestMod: ManifestMod = {
        filename,
        sourceId: filename, // Para local usamos el nombre como ID
        versionId: 'local',
        source: 'local',
        side: 'both',
        sha256,
        localPath: filePath, // Guardamos la ruta para subirlo al publicar
      }

      addMod(manifestMod)
      navigate('/admin/mods')
    } catch {
      setError('Error al importar el archivo local.')
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/admin/mods')}
            className="flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
            Volver
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-default">Añadir Mod</h1>
            <p className="text-muted text-sm">Busca en CurseForge/Modrinth o sube un archivo propio</p>
          </div>
        </div>
        <Button variant="secondary" onClick={handleImportLocal}>
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
          </svg>
          Importar Local...
        </Button>
      </div>

      <div className="flex gap-3">
        <select
          value={source}
          onChange={(e) => setSource(e.target.value as 'curseforge' | 'modrinth')}
          className="px-3 py-2 rounded-lg bg-surface border border-border text-default text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="curseforge">CurseForge</option>
          <option value="modrinth">Modrinth</option>
        </select>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nombre del mod..."
          className="flex-1 px-3 py-2.5 rounded-lg bg-surface border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all"
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <Button variant="primary" onClick={handleSearch} disabled={isSearching || !query}>
          {isSearching ? 'Buscando...' : 'Buscar'}
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-400/10 border border-red-400/20 text-red-400 text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {results.map((mod) => (
          <div key={mod.sourceId} className="bg-surface border border-border rounded-xl p-4 flex gap-4 animate-slide-up">
            {mod.iconUrl ? (
              <img src={mod.iconUrl} alt={mod.name} className="w-16 h-16 rounded-lg bg-surface-2 object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-lg bg-surface-2 flex items-center justify-center text-muted">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                </svg>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-default truncate">{mod.name}</h3>
                  <p className="text-sm text-muted line-clamp-2 mt-1">{mod.description}</p>
                </div>
                <Button size="sm" variant="primary" onClick={() => handleAddLatest(mod)}>
                  Añadir
                </Button>
              </div>
            </div>
          </div>
        ))}
        {results.length === 0 && !isSearching && query && (
          <div className="text-center py-12 text-muted">No se encontraron resultados.</div>
        )}
      </div>
    </div>
  )
}
