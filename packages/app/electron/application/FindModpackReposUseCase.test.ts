import { describe, it, expect, vi } from 'vitest'
import { FindModpackReposUseCase } from './FindModpackReposUseCase'
import type { ModpackRepoPort, WritableRepo } from './FindModpackReposUseCase'

function repo(name: string, createdByApp = false): WritableRepo {
  return { owner: 'yo', repo: name, htmlUrl: `https://github.com/yo/${name}`, private: true, createdByApp }
}

function setup(repos: WritableRepo[], releases: Record<string, string>): ModpackRepoPort {
  return {
    listWritableRepos: vi.fn().mockResolvedValue(repos),
    getLatestRelease: vi.fn(async (_owner: string, name: string) => {
      const tagName = releases[name]
      if (!tagName) throw new Error('Not Found')
      return { tagName }
    }),
  }
}

describe('FindModpackReposUseCase', () => {
  it('devuelve los repos que tienen un manifest publicado, con su versión', async () => {
    const port = setup([repo('mi-pack'), repo('otro-proyecto')], { 'mi-pack': 'v1.2.0' })

    const found = await new FindModpackReposUseCase(port).execute()

    expect(found).toEqual([
      { owner: 'yo', repo: 'mi-pack', htmlUrl: 'https://github.com/yo/mi-pack', private: true, latestVersion: '1.2.0' },
    ])
  })

  it('incluye los packs creados por la app que aún no publican versiones', async () => {
    const port = setup([repo('pack-nuevo', true)], {})

    const found = await new FindModpackReposUseCase(port).execute()

    expect(found).toMatchObject([{ repo: 'pack-nuevo', latestVersion: null }])
  })

  it('ordena por nombre y revisa todos los repos aunque sean muchos', async () => {
    const names = Array.from({ length: 12 }, (_, i) => `pack-${String(12 - i).padStart(2, '0')}`)
    const port = setup(names.map(n => repo(n)), Object.fromEntries(names.map(n => [n, 'v1.0.0'])))

    const found = await new FindModpackReposUseCase(port).execute()

    expect(port.getLatestRelease).toHaveBeenCalledTimes(12)
    expect(found.map(f => f.repo)).toEqual([...names].sort())
  })

  it('sin repos no consulta releases', async () => {
    const port = setup([], {})

    expect(await new FindModpackReposUseCase(port).execute()).toEqual([])
    expect(port.getLatestRelease).not.toHaveBeenCalled()
  })
})
