import { useCallback, useEffect } from 'react'
import { useModpackStore } from '../store'

export function useModpackUpdate() {
  const modpack = useModpackStore(s => s.currentModpack)
  const setUpdateStatus = useModpackStore(s => s.setUpdateStatus)
  const updateStatus = useModpackStore(s => s.updateStatus)

  const checkForUpdate = useCallback(async () => {
    if (!modpack) return

    setUpdateStatus({ state: 'checking' })

    try {
      const appVersion = await window.api.system.getAppVersion()
      const result = await window.api.modpack.checkForUpdate({
        owner: modpack.repoOwner,
        repo: modpack.repoName,
        currentPackVersion: modpack.currentPackVersion,
        appVersion,
      })

      if ('appUpdateRequired' in result && result.appUpdateRequired) {
        setUpdateStatus({
          state: 'app-update-required',
          minimumAppVersion: result.minimumAppVersion,
        })
        return
      }

      if (result.updateAvailable) {
        setUpdateStatus({
          state: 'update-available',
          latestVersion: result.latestVersion,
          manifest: result.manifest,
        })
      } else {
        setUpdateStatus({ state: 'up-to-date', latestVersion: result.latestVersion })
      }
    } catch (error) {
      // Si hay un error de red se trata como offline
      const isNetworkError =
        error instanceof Error &&
        (error.message.includes('ENOTFOUND') ||
          error.message.includes('ECONNREFUSED') ||
          error.message.includes('Network Error'))

      if (isNetworkError) {
        setUpdateStatus({ state: 'offline' })
      } else {
        setUpdateStatus({
          state: 'error',
          message: error instanceof Error ? error.message : 'Error desconocido',
        })
      }
    }
  }, [modpack, setUpdateStatus])

  // Verificar al montar si hay modpack configurado y el estado es idle
  useEffect(() => {
    if (modpack && updateStatus.state === 'idle') {
      checkForUpdate()
    }
  }, [modpack, updateStatus.state, checkForUpdate])

  return { checkForUpdate, updateStatus }
}
