import { describe, it, expect, vi } from 'vitest'
import { CreateModpackRepoUseCase } from './CreateModpackRepoUseCase'
import type { GitHubRepoPort } from './CreateModpackRepoUseCase'

function makeMockPort(overrides: Partial<GitHubRepoPort> = {}): GitHubRepoPort {
  return {
    getAuthenticatedUser: vi.fn().mockResolvedValue({ login: 'testuser', avatarUrl: '' }),
    repoExists: vi.fn().mockResolvedValue(true),
    getRepoInfo: vi.fn().mockResolvedValue({
      owner: 'testuser',
      repo: 'mi-pack',
      htmlUrl: 'https://github.com/testuser/mi-pack',
      private: true,
    }),
    createRepo: vi.fn().mockResolvedValue({
      owner: 'testuser',
      repo: 'mi-pack',
      htmlUrl: 'https://github.com/testuser/mi-pack',
      private: true,
    }),
    ...overrides,
  }
}

describe('CreateModpackRepoUseCase — acción create', () => {
  it('crea el repo y retorna la info', async () => {
    const port = makeMockPort()
    const useCase = new CreateModpackRepoUseCase(port)

    const result = await useCase.execute({ action: 'create', repoName: 'mi-pack' })

    expect(port.createRepo).toHaveBeenCalledWith('mi-pack')
    expect(result.created).toBe(true)
    expect(result.owner).toBe('testuser')
    expect(result.repo).toBe('mi-pack')
  })
})

describe('CreateModpackRepoUseCase — acción connect', () => {
  it('conecta un repo existente y retorna la info', async () => {
    const port = makeMockPort()
    const useCase = new CreateModpackRepoUseCase(port)

    const result = await useCase.execute({
      action: 'connect',
      owner: 'testuser',
      repoName: 'mi-pack',
    })

    expect(port.repoExists).toHaveBeenCalledWith('testuser', 'mi-pack')
    expect(port.getRepoInfo).toHaveBeenCalledWith('testuser', 'mi-pack')
    expect(result.created).toBe(false)
  })

  it('lanza error si el repo no existe o no hay acceso', async () => {
    const port = makeMockPort({ repoExists: vi.fn().mockResolvedValue(false) })
    const useCase = new CreateModpackRepoUseCase(port)

    await expect(
      useCase.execute({ action: 'connect', owner: 'testuser', repoName: 'inexistente' }),
    ).rejects.toThrow('inexistente')
  })
})
