import { ipcMain } from 'electron'
import { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import { JourneyMapMigration } from '../infrastructure/migrations/JourneyMapMigration'
import { GenericCopyMigration } from '../infrastructure/migrations/GenericCopyMigration'
import { GenericDeleteMigration } from '../infrastructure/migrations/GenericDeleteMigration'
import { InstallModpackUseCase } from '../application/InstallModpackUseCase'
import type { DownloaderPort } from '../application/InstallModpackUseCase'
import { ApplyMigrationsUseCase } from '../application/ApplyMigrationsUseCase'
import { buildModUrlResolver } from '../application/ModUrlResolver'
import { InstalledPackStore } from '../infrastructure/instance/InstalledPackStore'
import type { FileMigration } from '@mc-modpack-manager/shared'
import { IPC } from './types'
import type {
  InstallModpackParams,
  InstallModpackResult,
  ApplyMigrationsParams,
  ApplyMigrationsResult,
} from './types'

// ─── Singletons ───────────────────────────────────────────────────────────────

const fs = new FileSystemAdapter()
const installedPacks = new InstalledPackStore()

const migrations = new Map<string, FileMigration>()
migrations.set('journeymap', new JourneyMapMigration())
migrations.set('generic-copy', new GenericCopyMigration())
migrations.set('generic-delete', new GenericDeleteMigration())

// ─── Adaptadores de puerto ────────────────────────────────────────────────────

const downloader: DownloaderPort = {
  download: (url, destPath, onProgress) =>
    fs.downloadFile(url, destPath, { ...(onProgress ? { onProgress } : {}) }),
  fileMatchesSha256: (filePath, hash) => fs.fileMatchesHash(filePath, hash),
}

// ─── Registro de handlers ─────────────────────────────────────────────────────

export function registerUpdateSystemIpcHandlers(): void {
  ipcMain.handle(
    IPC.MODPACK.INSTALL,
    async (_, params: InstallModpackParams): Promise<InstallModpackResult> => {
      // TODO: Pasar curseForgeApiKey si se agrega a params en el futuro
      const resolver = buildModUrlResolver(undefined)
      const useCase = new InstallModpackUseCase(fs, resolver, downloader)
      const result = await useCase.execute({
        manifest: params.manifest,
        instancePath: params.instancePath,
      })
      // El lanzador lee de aquí qué versión de Minecraft y loader tiene la instancia
      await installedPacks.writeFromManifest(params.instancePath, params.manifest)
      return result
    },
  )

  ipcMain.handle(
    IPC.MODPACK.APPLY_MIGRATIONS,
    async (_, params: ApplyMigrationsParams): Promise<ApplyMigrationsResult> => {
      const useCase = new ApplyMigrationsUseCase(migrations, fs)
      return useCase.execute({
        manifest: params.manifest,
        instancePath: params.instancePath,
        oldVersion: params.oldVersion,
        ...(params.oldServerIp ? { oldServerIp: params.oldServerIp } : {}),
      })
    },
  )
}
