import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminStore } from '../../features/admin/store'
import { useModpackStore } from '../../features/modpack/store'
import Button from '../../shared/components/Button'
import GameVersionPicker from '../../features/versions/components/GameVersionPicker'
import type { GameTargetValue } from '../../features/versions/types'
import type { ManifestMod, ModVersion } from '@mc-modpack-manager/shared'

export default function ModList() {
  const navigate = useNavigate()
  const { draftManifest, setDraftManifest, removeMod, updateMod, toggleModPin } = useAdminStore()
  const { currentModpack, updateStatus, curseForgeApiKey } = useModpackStore()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [isCheckingUpdates, setIsCheckingCheckingUpdates] = useState(false)
  const [updatesAvailable, setUpdatesAvailable] = useState<Record<string, ModVersion>>({})

  // Inicializar borrador si está vacío
  useEffect(() => {
    if (draftManifest && draftManifest.mods.length > 0) return
    if (!draftManifest && updateStatus.state === 'up-to-date') {
      setDraftManifest({
        packVersion: '1.0.0',
        packName: currentModpack?.name || 'Mi Modpack',
        // Se completan con la versión más reciente desde el selector de versión
        gameVersion: '',
        loader: { id: 'neoforge', version: '' },
        serverIp: '',
        changelog: '',
        minimumAppVersion: '0.1.0',
        mods: [],
        migrations: []
      })
    }
    if (!draftManifest && updateStatus.state === 'update-available') {
      setDraftManifest(updateStatus.manifest)
    }
  }, [draftManifest, updateStatus, setDraftManifest, currentModpack])

  const handleCheckUpdates = async () => {
    if (!draftManifest || !curseForgeApiKey || !currentModpack) return
    
    setIsCheckingCheckingUpdates(true)
    try {
      // Solo buscamos actualizaciones para mods de CurseForge que NO estén pinned
      const modsToCheck = draftManifest.mods
        .filter(m => m.source === 'curseforge' && !m.pinned)
        .map(m => m.sourceId)

      if (modsToCheck.length === 0) {
        alert('No hay mods para actualizar (todos están congelados o son locales).')
        return
      }

      const results = await window.api.modSource.checkUpdates({
        modIds: modsToCheck,
        gameVersion: draftManifest.gameVersion,
        loader: draftManifest.loader.id,
        curseForgeApiKey
      })

      setUpdatesAvailable(results)
      
      const count = Object.keys(results).filter(id => {
        const mod = draftManifest.mods.find(m => m.sourceId === id)
        return mod && results[id].versionId !== mod.versionId
      }).length

      alert(count > 0 ? `Se han encontrado ${count} actualizaciones disponibles.` : 'Todos los mods están al día.')
    } catch {
      alert('Error al buscar actualizaciones en CurseForge.')
    } finally {
      setIsCheckingCheckingUpdates(false)
    }
  }

  const handleUpdateMod = async (modId: string, latestVersion: ModVersion) => {
    updateMod(modId, {
      versionId: latestVersion.versionId,
      versionDisplay: latestVersion.name.replace('.jar', ''),
      sha256: latestVersion.sha256 // Nota: CF a veces no da el hash real aquí, se recalcula al publicar
    })
    // Quitamos de la lista de pendientes
    const nextUpdates = { ...updatesAvailable }
    delete nextUpdates[modId]
    setUpdatesAvailable(nextUpdates)
  }

  const handleUpdateAll = async () => {
    const ids = Object.keys(updatesAvailable)
    for (const id of ids) {
      const mod = draftManifest?.mods.find(m => m.sourceId === id)
      if (mod && !mod.pinned) {
        await handleUpdateMod(mod.versionId, updatesAvailable[id])
      }
    }
    alert('Se han actualizado todos los mods disponibles.')
  }

  const target = useMemo<GameTargetValue | null>(
    () => (draftManifest ? { gameVersion: draftManifest.gameVersion, loader: draftManifest.loader } : null),
    [draftManifest],
  )

  const handleTargetChange = useCallback((next: GameTargetValue) => {
    const current = useAdminStore.getState().draftManifest
    if (!current) return
    setDraftManifest({ ...current, gameVersion: next.gameVersion, loader: next.loader })
  }, [setDraftManifest])

  const filteredMods = draftManifest?.mods.filter(m => 
    m.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.versionDisplay?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || []

  if (!draftManifest) {
    return <div className="p-8 text-center animate-pulse"><p className="text-muted">Cargando...</p></div>
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-default tracking-tight">Contenido del Modpack</h1>
          <p className="text-sm text-muted">Gestiona {draftManifest.mods.length} mods instalados</p>
        </div>
        <div className="flex gap-3">
          {Object.keys(updatesAvailable).length > 0 && !isCheckingUpdates && (
            <Button variant="secondary" onClick={handleUpdateAll} className="text-green-500 border-green-500/20 hover:bg-green-500/5">
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              Actualizar Todo
            </Button>
          )}
          <Button variant="secondary" onClick={handleCheckUpdates} disabled={isCheckingUpdates || !curseForgeApiKey}>
            {isCheckingUpdates ? (
              <div className="w-4 h-4 border-2 border-muted border-t-accent rounded-full animate-spin mr-2" />
            ) : (
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
            )}
            Buscar Actualizaciones
          </Button>
          <Button variant="primary" onClick={() => navigate('/admin/mods/add')}>
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Añadir Mod
          </Button>
        </div>
      </div>

      {target && (
        <section className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-default">Versión del juego</h2>
            <p className="text-xs text-muted mt-0.5">
              Los jugadores instalarán exactamente esta versión de Minecraft y del loader al actualizar.
            </p>
          </div>
          <GameVersionPicker value={target} onChange={handleTargetChange} />
          {draftManifest.mods.length > 0 && (
            <p className="text-xs text-warning">
              Si cambias la versión de Minecraft, algunos mods pueden dejar de ser compatibles. Revísalos antes de publicar.
            </p>
          )}
        </section>
      )}

      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
        </svg>
        <input 
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Buscar mod..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface border border-border text-default text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all"
        />
      </div>

      <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-2 text-muted font-bold border-b border-border uppercase tracking-widest text-[10px]">
            <tr>
              <th className="px-4 py-4 w-10 text-center">Pin</th>
              <th className="px-4 py-4">Archivo / Versión</th>
              <th className="px-4 py-4">Entorno</th>
              <th className="px-4 py-4">Estado</th>
              <th className="px-4 py-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredMods.map((mod) => {
              const latest = updatesAvailable[mod.sourceId]
              const hasUpdate = latest && latest.versionId !== mod.versionId

              return (
                <tr key={mod.versionId} className={`group transition-colors ${mod.pinned ? 'bg-accent/[0.03]' : 'hover:bg-default/[0.02]'}`}>
                  <td className="px-4 py-3 text-center">
                    <button 
                      onClick={() => toggleModPin(mod.versionId)}
                      className={`transition-all ${mod.pinned ? 'text-accent scale-110' : 'text-muted/20 hover:text-accent group-hover:opacity-100'}`}
                      title={mod.pinned ? 'Congelado' : 'Congelar'}
                    >
                      {mod.pinned ? (
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" clipRule="evenodd" /></svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 1 1 9 0v3.75M3.75 21.75h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H3.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-default truncate max-w-[320px]">{mod.filename}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted font-mono">{mod.source} · {mod.versionId}</span>
                      {mod.versionDisplay && <span className="text-[10px] px-1.5 py-0.25 rounded bg-surface-3 border border-border text-default font-black italic">v{mod.versionDisplay}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={mod.side}
                      onChange={(e) => updateMod(mod.versionId, { side: e.target.value as ManifestMod['side'] })}
                      className="bg-surface-2 text-[10px] font-black text-muted border border-border rounded px-2 py-1 uppercase"
                    >
                      <option value="both">Both</option>
                      <option value="client">Client</option>
                      <option value="server">Server</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    {!curseForgeApiKey ? (
                      <span className="text-[10px] text-muted italic">Sin API Key</span>
                    ) : mod.pinned ? (
                      <span className="text-[10px] text-accent font-bold uppercase tracking-widest flex items-center gap-1.5">
                         <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" /></svg>
                         Congelado
                      </span>
                    ) : hasUpdate ? (
                      <Button variant="primary" size="sm" onClick={() => handleUpdateMod(mod.versionId, latest)} className="py-1 px-3 text-[9px] h-auto bg-green-600 hover:bg-green-500 border-none shadow-sm font-black">
                        Actualizar
                      </Button>
                    ) : (
                      <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1.5">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                        Al día
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => removeMod(mod.versionId)} className="text-[10px] font-black text-muted/50 hover:text-danger transition-colors uppercase tracking-widest">Eliminar</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
