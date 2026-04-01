import { describe, it, expect, vi } from 'vitest'
import { DetectLaunchersUseCase } from './DetectLaunchersUseCase'
import type { LauncherIntegration } from '@mc-modpack-manager/shared'

function makeLauncher(id: string, installPath: string | null): LauncherIntegration {
  return {
    id,
    displayName: `${id} Launcher`,
    detect: vi.fn().mockResolvedValue(installPath),
    listProfiles: vi.fn().mockResolvedValue([]),
    createOrUpdateProfile: vi.fn().mockResolvedValue(undefined),
    launch: vi.fn().mockResolvedValue(undefined),
  }
}

describe('DetectLaunchersUseCase', () => {
  it('retorna los launchers detectados', async () => {
    const useCase = new DetectLaunchersUseCase([
      makeLauncher('official', '/path/to/.minecraft'),
      makeLauncher('sklauncher', '/path/to/SKlauncher'),
    ])

    const result = await useCase.execute()

    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({ id: 'official', installPath: '/path/to/.minecraft' })
    expect(result[1]).toMatchObject({ id: 'sklauncher', installPath: '/path/to/SKlauncher' })
  })

  it('excluye launchers que no están instalados (detect retorna null)', async () => {
    const useCase = new DetectLaunchersUseCase([
      makeLauncher('official', '/path/to/.minecraft'),
      makeLauncher('sklauncher', null),
    ])

    const result = await useCase.execute()

    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe('official')
  })

  it('retorna array vacío si ningún launcher está instalado', async () => {
    const useCase = new DetectLaunchersUseCase([
      makeLauncher('official', null),
      makeLauncher('sklauncher', null),
    ])

    const result = await useCase.execute()

    expect(result).toHaveLength(0)
  })

  it('no falla si detect lanza una excepción (la ignora)', async () => {
    const failing: LauncherIntegration = {
      id: 'broken',
      displayName: 'Broken',
      detect: vi.fn().mockRejectedValue(new Error('acceso denegado')),
      listProfiles: vi.fn(),
      createOrUpdateProfile: vi.fn(),
      launch: vi.fn(),
    }

    const useCase = new DetectLaunchersUseCase([
      failing,
      makeLauncher('official', '/path/to/.minecraft'),
    ])

    const result = await useCase.execute()

    // El launcher que falla se ignora, el otro sí se detecta
    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe('official')
  })

  it('retorna array vacío cuando no hay launchers registrados', async () => {
    const useCase = new DetectLaunchersUseCase([])
    const result = await useCase.execute()
    expect(result).toHaveLength(0)
  })
})
