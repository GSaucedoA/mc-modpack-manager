import { useState } from 'react'
import { useModpackStore } from '../store'

export interface ManualDownload {
  filename: string
  pageUrl: string
}

export type PackInstallState =
  | { state: 'idle' }
  | { state: 'installing' }
  | { state: 'needs-manual'; mods: ManualDownload[] }
  | { state: 'error'; message: string }

/**
 * Instala la versión nueva del pack en la instancia del jugador:
 * respaldo → mods que cambiaron (verificados por hash) → migraciones.
 * Si hay mods que se deben bajar a mano, la versión no se marca como instalada.
 */
export function usePackInstall() {
  const [installState, setInstallState] = useState<PackInstallState>({ state: 'idle' })

  const install = async (): Promise<void> => {
    const { currentModpack, updateStatus, applyUpdate } = useModpackStore.getState()
    if (!currentModpack || updateStatus.state !== 'update-available') return

    const { manifest } = updateStatus
    const { instancePath, currentPackVersion: oldVersion } = currentModpack
    setInstallState({ state: 'installing' })

    try {
      const result = await window.api.modpack.install({ manifest, instancePath })
      if (result.manual.length > 0) {
        setInstallState({ state: 'needs-manual', mods: result.manual })
        return
      }

      const migrations = await window.api.modpack.applyMigrations({ manifest, instancePath, oldVersion })
      if (migrations.failed.length > 0) {
        const failed = migrations.failed.map(f => f.id).join(', ')
        setInstallState({ state: 'error', message: `Fallaron migraciones: ${failed}. Tus archivos quedaron respaldados.` })
        return
      }

      applyUpdate(manifest.packVersion)
      setInstallState({ state: 'idle' })
    } catch (error) {
      setInstallState({ state: 'error', message: error instanceof Error ? error.message : 'Error desconocido' })
    }
  }

  const dismiss = (): void => setInstallState({ state: 'idle' })

  return { installState, install, dismiss }
}
