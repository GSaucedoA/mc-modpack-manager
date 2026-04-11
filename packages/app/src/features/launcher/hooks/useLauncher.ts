import { useState } from 'react'
import { useLauncherStore } from '../store'
import { useModpackStore } from '../../modpack/store'
import type { Modpack, ManifestVersion } from '@mc-modpack-manager/shared'

export function useLauncher() {
  const { selectedLauncherId, activeProfileId, setDetected, selectLauncher, setActiveProfile } =
    useLauncherStore()
  const modpack = useModpackStore(s => s.currentModpack)
  const [launching, setLaunching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const detectLaunchers = async () => {
    const detected = await window.api.launcher.detect()
    setDetected(detected)
    return detected
  }

  const setupProfile = async (modpack: Modpack, manifest: ManifestVersion) => {
    if (!selectedLauncherId) throw new Error('No hay launcher seleccionado')

    const profileId = `mcmm-${modpack.id}`
    await window.api.launcher.createOrUpdateProfile({
      launcherId: selectedLauncherId,
      customPath: modpack.launcherDataPath ?? undefined,
      profile: {
        id: profileId,
        name: modpack.name,
        instancePath: modpack.instancePath,
        gameVersion: manifest.gameVersion,
        loaderVersion: manifest.loader.version,
      },
    })

    setActiveProfile(profileId)
    return profileId
  }

  const launch = async () => {
    if (!selectedLauncherId || !activeProfileId) {
      setError('Launcher o perfil no configurado')
      return
    }

    setLaunching(true)
    setError(null)

    try {
      await window.api.launcher.launch({
        launcherId: selectedLauncherId,
        profileId: activeProfileId,
        customPath: modpack?.launcherDataPath ?? undefined,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al lanzar el launcher')
    } finally {
      setLaunching(false)
    }
  }

  return {
    selectedLauncherId,
    activeProfileId,
    launching,
    error,
    detectLaunchers,
    setupProfile,
    launch,
    selectLauncher,
  }
}
