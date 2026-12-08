import type { RepoInfo } from '../infrastructure/GitHubAdapter'

export interface GitHubRepoPort {
  getAuthenticatedUser(patOverride?: string): Promise<{ login: string; avatarUrl: string }>
  repoExists(owner: string, repo: string): Promise<boolean>
  getRepoInfo(owner: string, repo: string): Promise<RepoInfo>
  createRepo(name: string): Promise<RepoInfo>
}

export type CreateModpackRepoParams =
  | { action: 'create'; repoName: string }
  | { action: 'connect'; owner: string; repoName: string }

export interface CreateModpackRepoResult {
  owner: string
  repo: string
  htmlUrl: string
  created: boolean
}

export class CreateModpackRepoUseCase {
  constructor(private readonly github: GitHubRepoPort) {}

  async execute(params: CreateModpackRepoParams): Promise<CreateModpackRepoResult> {
    if (params.action === 'create') {
      try {
        const repoInfo = await this.github.createRepo(params.repoName)
        return {
          owner: repoInfo.owner,
          repo: repoInfo.repo,
          htmlUrl: repoInfo.htmlUrl,
          created: true,
        }
      } catch (error) {
        // Si el error es que el repo ya existe, intentamos conectar
        const isAlreadyExists = isRepoAlreadyExistsError(error)
        
        if (isAlreadyExists) {
          const user = await this.github.getAuthenticatedUser()
          const repoInfo = await this.github.getRepoInfo(user.login, params.repoName)
          return {
            owner: repoInfo.owner,
            repo: repoInfo.repo,
            htmlUrl: repoInfo.htmlUrl,
            created: false,
          }
        }
        throw error
      }
    }

    // Conectar repo existente: verificar acceso
    const exists = await this.github.repoExists(params.owner, params.repoName)
    if (!exists) {
      throw new Error(
        `No se encontró el repositorio ${params.owner}/${params.repoName} o no tienes acceso`,
      )
    }

    const repoInfo = await this.github.getRepoInfo(params.owner, params.repoName)
    return {
      owner: repoInfo.owner,
      repo: repoInfo.repo,
      htmlUrl: repoInfo.htmlUrl,
      created: false,
    }
  }
}

interface GitHubRequestErrorShape {
  status?: number
  errors?: Array<{ message?: string }>
}

function isRepoAlreadyExistsError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const { status, errors } = error as GitHubRequestErrorShape
  return status === 422 || (errors?.some(e => e.message?.includes('already exists')) ?? false)
}
