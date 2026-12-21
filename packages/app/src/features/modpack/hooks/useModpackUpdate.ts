import { useCallback, useEffect } from 'react'
import { useModpackStore } from '../store'

const NO_ACCESS_MESSAGE =
  'GitHub no deja ver el repositorio de este pack. Si es privado, conecta en Ajustes una cuenta de GitHub que tenga acceso.'

export function useModpackUpdate() {
  const modpack = useModpackStore(s => s.currentModpack)
  const setUpdateStatus = useModpackStore(s => s.setUpdateStatus)
  const updateStatus = useModpackStore(s => s.updateStatus)

  const githubPat = useModpackStore(s => s.githubPat)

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
        ...(githubPat ? { githubPat } : {}),
      })

      if ('problem' in result) {
        setUpdateStatus(
          result.problem === 'offline'
            ? { state: 'offline' }
            : { state: 'error', message: result.problem === 'no-access' ? NO_ACCESS_MESSAGE : result.message },
        )
        return
      }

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
      setUpdateStatus({ state: 'error', message: error instanceof Error ? error.message : 'Error desconocido' })
    }
  }, [modpack, githubPat, setUpdateStatus])

  // Verificar al montar si hay modpack configurado y el estado es idle
  useEffect(() => {
    if (modpack && updateStatus.state === 'idle') {
      checkForUpdate()
    }
  }, [modpack, updateStatus.state, checkForUpdate])

  return { checkForUpdate, updateStatus }
}
