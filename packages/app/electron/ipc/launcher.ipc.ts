import { ipcMain } from 'electron'
import type { LauncherIntegration, LauncherProfile } from '@mc-modpack-manager/shared'
import { OfficialLauncherIntegration } from '../infrastructure/launcher-integrations/OfficialLauncherIntegration'
import { SKLauncherIntegration } from '../infrastructure/launcher-integrations/SKLauncherIntegration'
import { DetectLaunchersUseCase } from '../application/DetectLaunchersUseCase'
import { IPC } from './types'
import type {
  DetectedLauncher,
  LauncherProfileInfo,
  ListProfilesParams,
  CreateOrUpdateProfileParams,
  LaunchParams,
} from './types'

// ─── Singletons ───────────────────────────────────────────────────────────────

const launchers: LauncherIntegration[] = [
  new OfficialLauncherIntegration(),
  new SKLauncherIntegration(),
]

function getLauncher(id: string): LauncherIntegration {
  const launcher = launchers.find(l => l.id === id)
  if (!launcher) throw new Error(`Launcher desconocido: ${id}`)
  return launcher
}

// ─── Registro ─────────────────────────────────────────────────────────────────

export function registerLauncherIpcHandlers(): void {
  ipcMain.handle(
    IPC.LAUNCHER.DETECT,
    async (): Promise<DetectedLauncher[]> => {
      const useCase = new DetectLaunchersUseCase(launchers)
      return useCase.execute()
    },
  )

  ipcMain.handle(
    IPC.LAUNCHER.LIST_PROFILES,
    async (_, params: ListProfilesParams): Promise<LauncherProfileInfo[]> => {
      return getLauncher(params.launcherId).listProfiles(params.customPath)
    },
  )

  ipcMain.handle(
    IPC.LAUNCHER.CREATE_OR_UPDATE_PROFILE,
    async (_, params: CreateOrUpdateProfileParams): Promise<void> => {
      const profile: LauncherProfile = {
        id: params.profile.id,
        name: params.profile.name,
        instancePath: params.profile.instancePath,
        gameVersion: params.profile.gameVersion,
        loaderVersion: params.profile.loaderVersion,
      }
      return getLauncher(params.launcherId).createOrUpdateProfile(profile, params.customPath)
    },
  )

  ipcMain.handle(
    IPC.LAUNCHER.LAUNCH,
    async (_, params: LaunchParams): Promise<void> => {
      return getLauncher(params.launcherId).launch(params.profileId, params.customPath)
    },
  )
}
