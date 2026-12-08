import { useState } from 'react'
import { useLauncherStore } from '../store'
import { useModpackStore } from '../../modpack/store'
import type { Modpack, ManifestVersion } from '@mc-modpack-manager/shared'

export function useLauncher() {
  const { setDetected } = useLauncherStore()
  const { currentModpack, setCurrentModpack } = useModpackStore()
  const [launching, setLaunching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const detectLaunchers = async () => {
    const detected = await window.api.launcher.detect()
    setDetected(detected)
    return detected
  }

  const setupProfile = async (modpack: import('@mc-modpack-manager/shared').Modpack, manifest: import('@mc-modpack-manager/shared').ManifestVersion) => {
    if (!modpack.launcherId) throw new Error('No hay launcher seleccionado')

    const profileId = `mcmm-${modpack.id}`
    await window.api.launcher.createOrUpdateProfile({
      launcherId: modpack.launcherId,
      customPath: modpack.launcherDataPath ?? undefined,
      profile: {
        id: profileId,
        name: modpack.name,
        instancePath: modpack.instancePath,
        gameVersion: manifest.gameVersion,
        loaderVersion: manifest.loader.version,
      },
    })

    // Actualizar el modpack en el store con el nuevo profileId
    setCurrentModpack({ ...modpack, launcherProfileId: profileId })
    return profileId
  }

  const launch = async () => {
    if (!currentModpack?.launcherId || !currentModpack?.launcherProfileId) {
      setError('Launcher o perfil no configurado')
      return
    }

    setLaunching(true)
    setError(null)

    try {
      await window.api.launcher.launch({
        launcherId: currentModpack.launcherId,
        profileId: currentModpack.launcherProfileId,
        customPath: currentModpack.launcherDataPath ?? undefined,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al lanzar el launcher')
    } finally {
      setLaunching(false)
    }
  }

  return {
    launching,
    error,
    detectLaunchers,
    setupProfile,
    launch,
  }
}
