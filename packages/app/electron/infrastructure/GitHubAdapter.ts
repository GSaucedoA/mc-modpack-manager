import { Octokit } from '@octokit/rest'
import axios from 'axios'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { WritableRepo } from '../application/FindModpackReposUseCase'

/** Marca los repos que crea la app, para reconocerlos aunque aún no tengan versiones */
const MODPACK_REPO_DESCRIPTION = 'MCModPackManager — releases del modpack'

export interface GitHubRelease {
  tagName: string
  publishedAt: string
  /** ID del asset manifest.json en la release */
  manifestAssetId: number
  manifestAssetUrl: string
  overridesAssetUrl?: string
}

export interface GitHubUser {
  login: string
  avatarUrl: string
}

export interface RepoInfo {
  owner: string
  repo: string
  htmlUrl: string
  private: boolean
}

/**
 * Adaptador para la API de GitHub. Puede operar en modo público (sin PAT)
 * o autenticado (con PAT) para acceder a repos privados y realizar acciones admin.
 */
export class GitHubAdapter {
  private pat: string | null = null

  constructor(pat?: string) {
    if (pat) this.pat = pat
  }

  authenticate(pat: string): void {
    this.pat = pat
  }

  clearAuth(): void {
    this.pat = null
  }

  isAuthenticated(): boolean {
    return this.pat !== null
  }

  private makeClient(patOverride?: string): Octokit {
    const token = patOverride ?? this.pat ?? undefined
    return new Octokit(token ? { auth: token } : undefined)
  }

  async getAuthenticatedUser(patOverride?: string): Promise<GitHubUser> {
    const client = this.makeClient(patOverride)
    const { data } = await client.users.getAuthenticated()
    return { login: data.login, avatarUrl: data.avatar_url }
  }

  async getLatestRelease(owner: string, repo: string): Promise<GitHubRelease> {
    const client = this.makeClient()
    const { data } = await client.repos.getLatestRelease({ owner, repo })

    const manifestAsset = data.assets.find(a => a.name === 'manifest.json')
    if (!manifestAsset) {
      throw new GitHubAdapterError(`No se encontró manifest.json en el release ${data.tag_name}`)
    }

    const overridesAsset = data.assets.find(a => a.name === 'overrides.zip')

    const release: GitHubRelease = {
      tagName: data.tag_name,
      publishedAt: data.published_at ?? new Date().toISOString(),
      manifestAssetId: manifestAsset.id,
      manifestAssetUrl: manifestAsset.url,
    }
    if (overridesAsset) {
      release.overridesAssetUrl = overridesAsset.url
    }
    return release
  }

  async downloadManifest(release: GitHubRelease): Promise<ManifestVersion> {
    // Usa la URL de la API de assets, no browser_download_url,
    // para que funcione igual en repos públicos y privados.
    const headers: Record<string, string> = {
      Accept: 'application/octet-stream',
    }
    if (this.pat) {
      headers['Authorization'] = `Bearer ${this.pat}`
    }

    const response = await axios.get<ManifestVersion>(release.manifestAssetUrl, {
      headers,
      maxRedirects: 5,
    })

    return response.data
  }

  async repoExists(owner: string, repo: string): Promise<boolean> {
    try {
      await this.makeClient().repos.get({ owner, repo })
      return true
    } catch {
      return false
    }
  }

  async getRepoInfo(owner: string, repo: string): Promise<RepoInfo> {
    const client = this.makeClient()
    const { data } = await client.repos.get({ owner, repo })
    return {
      owner: data.owner.login,
      repo: data.name,
      htmlUrl: data.html_url,
      private: data.private,
    }
  }

  async listWritableRepos(): Promise<WritableRepo[]> {
    const client = this.makeClient()
    const repos = await client.paginate(client.repos.listForAuthenticatedUser, {
      affiliation: 'owner,collaborator',
      per_page: 100,
    })
    return repos
      .filter(r => !r.archived && r.permissions?.push)
      .map(r => ({
        owner: r.owner.login,
        repo: r.name,
        htmlUrl: r.html_url,
        private: r.private,
        createdByApp: r.description === MODPACK_REPO_DESCRIPTION,
      }))
  }

  async createRepo(name: string): Promise<RepoInfo> {
    if (!this.pat) throw new GitHubAdapterError('Se requiere autenticación para crear un repo')

    const client = this.makeClient()
    const { data } = await client.repos.createForAuthenticatedUser({
      name,
      private: true,
      description: MODPACK_REPO_DESCRIPTION,
      auto_init: true,
    })

    return {
      owner: data.owner.login,
      repo: data.name,
      htmlUrl: data.html_url,
      private: data.private,
    }
  }

  async listReleases(owner: string, repo: string) {
    const client = this.makeClient()
    const { data } = await client.repos.listReleases({ owner, repo })
    return data
  }

  async createRelease(owner: string, repo: string, tag: string, name: string, body: string) {
    const client = this.makeClient()
    const { data } = await client.repos.createRelease({
      owner,
      repo,
      tag_name: tag,
      name,
      body,
      draft: false,
      prerelease: false,
    })
    return data
  }

  async uploadAsset(owner: string, repo: string, releaseId: number, assetName: string, assetData: Buffer) {
    const client = this.makeClient()
    const { data } = await client.repos.uploadReleaseAsset({
      owner,
      repo,
      release_id: releaseId,
      name: assetName,
      data: assetData as unknown as string, // La firma de Octokit es confusa aquí pero acepta Buffer
    })
    return data
  }
}

export class GitHubAdapterError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GitHubAdapterError'
  }
}
