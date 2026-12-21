// ─── Puertos ──────────────────────────────────────────────────────────────────

export interface WritableRepo {
  owner: string
  repo: string
  htmlUrl: string
  private: boolean
  /** El repo lo creó esta app (aunque todavía no tenga versiones publicadas) */
  createdByApp: boolean
}

export interface ModpackRepoPort {
  /** Repos en los que el usuario puede publicar */
  listWritableRepos(): Promise<WritableRepo[]>
  /** Falla si no hay releases o si el último no trae manifest.json */
  getLatestRelease(owner: string, repo: string): Promise<{ tagName: string }>
}

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface FoundModpackRepo {
  owner: string
  repo: string
  htmlUrl: string
  private: boolean
  /** null: el pack existe pero aún no tiene versiones publicadas */
  latestVersion: string | null
}

/** Pocas a la vez para no gastar de golpe el límite de la API de GitHub */
const CONCURRENT_CHECKS = 5

// ─── Use case ─────────────────────────────────────────────────────────────────

/** Localiza los modpacks que el usuario ya administra: repos con un manifest publicado o creados por la app. */
export class FindModpackReposUseCase {
  constructor(private readonly github: ModpackRepoPort) {}

  async execute(): Promise<FoundModpackRepo[]> {
    const repos = await this.github.listWritableRepos()
    const found: FoundModpackRepo[] = []

    for (let i = 0; i < repos.length; i += CONCURRENT_CHECKS) {
      const batch = repos.slice(i, i + CONCURRENT_CHECKS)
      const results = await Promise.all(batch.map(repo => this.inspect(repo)))
      found.push(...results.filter((r): r is FoundModpackRepo => r !== null))
    }
    return found.sort((a, b) => a.repo.localeCompare(b.repo))
  }

  private async inspect(repo: WritableRepo): Promise<FoundModpackRepo | null> {
    const base = { owner: repo.owner, repo: repo.repo, htmlUrl: repo.htmlUrl, private: repo.private }
    try {
      const release = await this.github.getLatestRelease(repo.owner, repo.repo)
      return { ...base, latestVersion: release.tagName.replace(/^v/, '') }
    } catch {
      return repo.createdByApp ? { ...base, latestVersion: null } : null
    }
  }
}
