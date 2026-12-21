import { isNewerVersion, satisfiesMinimumVersion } from '@mc-modpack-manager/shared'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { GitHubRelease } from '../infrastructure/GitHubAdapter'

// Interfaz mínima que el use case necesita del adaptador
// (facilita el testing sin depender de la clase concreta)
export interface GitHubReleasePort {
  getLatestRelease(owner: string, repo: string): Promise<GitHubRelease>
  downloadManifest(release: GitHubRelease): Promise<ManifestVersion>
  repoExists(owner: string, repo: string): Promise<boolean>
}

export interface CheckModpackUpdateParams {
  owner: string
  repo: string
  currentPackVersion: string
  /** Versión de la app instalada, para validar minimumAppVersion */
  appVersion: string
}

/** Por qué no se pudo saber si el pack está al día */
export type CheckUpdateProblem = 'no-access' | 'offline' | 'unknown'

export type CheckModpackUpdateResult =
  | { updateAvailable: false; latestVersion: string }
  | { updateAvailable: true; latestVersion: string; manifest: ManifestVersion }
  | { updateAvailable: false; latestVersion: string; appUpdateRequired: true; minimumAppVersion: string }
  | { updateAvailable: false; latestVersion: string; problem: CheckUpdateProblem; message: string }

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
      const problem = classifyError(error)
      // GitHub responde 404 tanto si el repo no tiene releases como si no hay permiso para verlo
      if (problem === 'not-found' && (await this.github.repoExists(owner, repo))) {
        return { updateAvailable: false, latestVersion: currentPackVersion }
      }
      return {
        updateAvailable: false,
        latestVersion: currentPackVersion,
        problem: problem === 'not-found' ? 'no-access' : problem,
        message: error instanceof Error ? error.message : String(error),
      }
    }
  }
}

function classifyError(error: unknown): CheckUpdateProblem | 'not-found' {
  if (typeof error !== 'object' || error === null) return 'unknown'
  const { response, request } = error as { response?: { status?: number }; request?: unknown }
  if (response?.status === 404) return 'not-found'
  if (response?.status === 401) return 'no-access'
  // Octokit y axios adjuntan la petición; sin respuesta, no se llegó al servidor
  return request && !response ? 'offline' : 'unknown'
}
