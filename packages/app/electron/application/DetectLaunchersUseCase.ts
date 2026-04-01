import type { LauncherIntegration } from '@mc-modpack-manager/shared'

export interface DetectedLauncher {
  id: string
  displayName: string
  installPath: string
}

export class DetectLaunchersUseCase {
  constructor(private readonly launchers: LauncherIntegration[]) {}

  async execute(): Promise<DetectedLauncher[]> {
    const results = await Promise.allSettled(
      this.launchers.map(async launcher => {
        const installPath = await launcher.detect()
        if (!installPath) return null
        return {
          id: launcher.id,
          displayName: launcher.displayName,
          installPath,
        } satisfies DetectedLauncher
      }),
    )

    return results
      .filter(
        (r): r is PromiseFulfilledResult<DetectedLauncher> =>
          r.status === 'fulfilled' && r.value !== null,
      )
      .map(r => r.value)
  }
}
