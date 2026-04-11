import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminStore } from '../../features/admin/store'
import { useModpackStore } from '../../features/modpack/store'
import Button from '../../shared/components/Button'

export default function ModList() {
  const navigate = useNavigate()
  const { draftManifest, setDraftManifest, removeMod } = useAdminStore()
  const { updateStatus } = useModpackStore()

  // Inicializar borrador si está vacío
  useEffect(() => {
    if (!draftManifest && updateStatus.state === 'up-to-date') {
      setDraftManifest({
        packVersion: '1.0.0',
        packName: 'Mi Modpack',
        gameVersion: '1.20.1',
        loader: { id: 'neoforge', version: '20.1.0' },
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
  }, [draftManifest, updateStatus, setDraftManifest])

  if (!draftManifest) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted">Cargando manifiesto...</p>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Lista de Mods</h1>
          <p className="text-muted text-sm">Gestiona los mods incluidos en el modpack</p>
        </div>
        <Button variant="primary" onClick={() => navigate('/admin/mods/add')}>
          Añadir Mod
        </Button>
      </div>

      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-2 text-muted font-medium border-b border-border">
            <tr>
              <th className="px-4 py-3">Archivo</th>
              <th className="px-4 py-3">ID Versión</th>
              <th className="px-4 py-3">Fuente</th>
              <th className="px-4 py-3">Side</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {draftManifest.mods.map((mod) => (
              <tr key={mod.versionId} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 font-medium text-white truncate max-w-[200px]">{mod.filename}</td>
                <td className="px-4 py-3 text-muted font-mono text-xs">{mod.versionId}</td>
                <td className="px-4 py-3">
                  <span className="px-1.5 py-0.5 rounded bg-surface-3 border border-border text-[10px] uppercase text-muted">
                    {mod.source}
                  </span>
                </td>
                <td className="px-4 py-3">
                   <span className="text-xs text-muted">{mod.side}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button 
                    onClick={() => removeMod(mod.versionId)}
                    className="text-muted hover:text-red-400 transition-colors"
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
            {draftManifest.mods.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No hay mods en este modpack. Haz clic en "Añadir Mod" para empezar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
