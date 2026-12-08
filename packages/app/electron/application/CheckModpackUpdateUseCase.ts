import { isNewerVersion, satisfiesMinimumVersion } from '@mc-modpack-manager/shared'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { GitHubRelease } from '../infrastructure/GitHubAdapter'

// Interfaz mínima que el use case necesita del adaptador
// (facilita el testing sin depender de la clase concreta)
export interface GitHubReleasePort {
  getLatestRelease(owner: string, repo: string): Promise<GitHubRelease>
  downloadManifest(release: GitHubRelease): Promise<ManifestVersion>
}

export interface CheckModpackUpdateParams {
  owner: string
  repo: string
  currentPackVersion: string
  /** Versión de la app instalada, para validar minimumAppVersion */
  appVersion: string
}

export type CheckModpackUpdateResult =
  | { updateAvailable: false; latestVersion: string }
  | { updateAvailable: true; latestVersion: string; manifest: ManifestVersion }
  | { updateAvailable: false; latestVersion: string; appUpdateRequired: true; minimumAppVersion: string }

export class CheckModpackUpdateUseCase {
  constructor(private readonly github: GitHubReleasePort) {}

  async execute(params: CheckModpackUpdateParams): Promise<CheckModpackUpdateResult> {
    const { owner, repo, currentPackVersion, appVersion } = params

    try {
      const release = await this.github.getLatestRelease(owner, repo)
      const latestVersion = release.tagName.replace(/^v/, '')

      if (!isNewerVersion(latestVersion, currentPackVersion)) {
        return { updateAvailable: false, latestVersion }
      }

      // Hay una versión nueva: descargar manifest para validar versión mínima de la app
      const manifest = await this.github.downloadManifest(release)

      if (!satisfiesMinimumVersion(appVersion, manifest.minimumAppVersion)) {
        return {
          updateAvailable: false,
          latestVersion,
          appUpdateRequired: true,
          minimumAppVersion: manifest.minimumAppVersion,
        }
      }

      return { updateAvailable: true, latestVersion, manifest }
    } catch (error) {
      // Si no hay releases o el repo es nuevo, no hay actualización disponible
      return { updateAvailable: false, latestVersion: currentPackVersion }
    }
  }
}
