import type { ChildProcess } from 'child_process'
import { createInterface } from 'readline'
import { DEFAULT_EXTRA_JVM_ARGS, launch, type LaunchOption } from '@xmcl/core'
import type { GameLauncher, GameProcess, LaunchRequest } from '@mc-modpack-manager/shared'

export const LAUNCHER_NAME = 'MCModPackManager'

export class XmclGameLauncher implements GameLauncher {
  constructor(private readonly minecraftRoot: string) {}

  async launch(request: LaunchRequest): Promise<GameProcess> {
    const child = await launch(this.buildOptions(request))
    if (request.detached) child.unref()
    return wrapProcess(child)
  }

  buildOptions(request: LaunchRequest): LaunchOption {
    const { session, settings } = request
    return {
      gamePath: request.instancePath,
      resourcePath: this.minecraftRoot,
      javaPath: request.javaPath,
      version: request.versionId,
      gameProfile: { name: session.account.username, id: session.account.uuid },
      accessToken: session.accessToken,
      userType: 'mojang',
      launcherName: LAUNCHER_NAME,
      launcherBrand: LAUNCHER_NAME,
      minMemory: settings.minMemoryMb,
      maxMemory: settings.maxMemoryMb,
      // Si se pasan args propios, xmcl deja de agregar los recomendados: se conservan explícitamente
      extraJVMArgs: [...DEFAULT_EXTRA_JVM_ARGS, ...settings.jvmArgs],
      ...(settings.resolution ? { resolution: settings.resolution } : {}),
      ...(request.quickPlayServer ? { quickPlayMultiplayer: request.quickPlayServer } : {}),
      ...(request.detached ? { extraExecOption: { detached: true } } : {}),
    }
  }
}

function wrapProcess(child: ChildProcess): GameProcess {
  const logListeners: Array<(line: string) => void> = []
  const emit = (line: string): void => logListeners.forEach(listener => listener(line))

  for (const stream of [child.stdout, child.stderr]) {
    if (stream) createInterface({ input: stream }).on('line', emit)
  }

  return {
    pid: child.pid ?? -1,
    onExit: callback => {
      child.once('exit', code => callback(code))
    },
    onLog: callback => {
      logListeners.push(callback)
    },
  }
}
