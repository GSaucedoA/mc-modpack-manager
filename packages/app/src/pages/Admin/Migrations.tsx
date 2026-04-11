import { useState } from 'react'
import { useAdminStore } from '../../features/admin/store'
import Button from '../../shared/components/Button'
import type { MigrationDefinition } from '@mc-modpack-manager/shared'

export default function Migrations() {
  const { draftManifest, setDraftManifest } = useAdminStore()
  const [showAdd, setShowAdd] = useState(false)
  const [newMigration, setNewMigration] = useState<MigrationDefinition>({
    type: 'generic-copy',
    params: {},
    description: ''
  })

  if (!draftManifest) return null

  const addMigration = () => {
    setDraftManifest({
      ...draftManifest,
      migrations: [...draftManifest.migrations, newMigration]
    })
    setShowAdd(false)
    setNewMigration({ type: 'generic-copy', params: {}, description: '' })
  }

  const removeMigration = (index: number) => {
    const next = [...draftManifest.migrations]
    next.splice(index, 1)
    setDraftManifest({ ...draftManifest, migrations: next })
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Migraciones</h1>
          <p className="text-muted text-sm">Reglas para mover o borrar archivos al actualizar</p>
        </div>
        <Button variant="primary" onClick={() => setShowAdd(true)}>Añadir Regla</Button>
      </div>

      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-2 text-muted font-medium border-b border-border">
            <tr>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Descripción</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-white">
            {draftManifest.migrations.map((m, i) => (
              <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 font-mono text-accent text-xs uppercase">{m.type}</td>
                <td className="px-4 py-3 text-muted">{m.description}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => removeMigration(i)} className="text-muted hover:text-red-400">Eliminar</button>
                </td>
              </tr>
            ))}
            {draftManifest.migrations.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-muted">No hay reglas de migración configuradas.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-surface border border-border rounded-2xl p-6 w-full max-w-md space-y-4 animate-scale-up">
            <h2 className="text-xl font-bold text-white">Nueva Regla</h2>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted uppercase">Tipo</label>
                <select 
                  value={newMigration.type}
                  onChange={e => setNewMigration({...newMigration, type: e.target.value})}
                  className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-white"
                >
                  <option value="generic-copy">Copia Genérica</option>
                  <option value="generic-delete">Eliminación Genérica</option>
                  <option value="journeymap">JourneyMap (Waypoints)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted uppercase">Descripción</label>
                <input 
                  type="text"
                  value={newMigration.description}
                  onChange={e => setNewMigration({...newMigration, description: e.target.value})}
                  placeholder="Ej: Copiar configuración de shaders"
                  className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-white"
                />
              </div>

              {newMigration.type === 'generic-copy' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted uppercase">Origen</label>
                    <input 
                      type="text" 
                      onChange={e => setNewMigration({...newMigration, params: {...newMigration.params, from: e.target.value}})}
                      className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-white text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted uppercase">Destino</label>
                    <input 
                      type="text" 
                      onChange={e => setNewMigration({...newMigration, params: {...newMigration.params, to: e.target.value}})}
                      className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-white text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="secondary" className="flex-1" onClick={() => setShowAdd(false)}>Cancelar</Button>
              <Button variant="primary" className="flex-1" onClick={addMigration}>Añadir</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
