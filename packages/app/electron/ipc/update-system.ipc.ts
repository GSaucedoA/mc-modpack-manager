import { ipcMain } from 'electron'
import type { ManifestMod } from '@mc-modpack-manager/shared'
import { ModrinthModSource } from '../infrastructure/mod-sources/ModrinthModSource'
import { CurseForgeModSource } from '../infrastructure/mod-sources/CurseForgeModSource'
import { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import { JourneyMapMigration } from '../infrastructure/migrations/JourneyMapMigration'
import { GenericCopyMigration } from '../infrastructure/migrations/GenericCopyMigration'
import { GenericDeleteMigration } from '../infrastructure/migrations/GenericDeleteMigration'
import { InstallModpackUseCase } from '../application/InstallModpackUseCase'
import type { ModUrlResolverPort, DownloaderPort } from '../application/InstallModpackUseCase'
import { ApplyMigrationsUseCase } from '../application/ApplyMigrationsUseCase'
import type { FileMigration } from '@mc-modpack-manager/shared'
import { IPC } from './types'
import type {
  InstallModpackParams,
  InstallModpackResult,
  ApplyMigrationsParams,
  ApplyMigrationsResult,
} from './types'

// ─── Singletons ───────────────────────────────────────────────────────────────

const modrinth = new ModrinthModSource()
const fs = new FileSystemAdapter()

const migrations = new Map<string, FileMigration>()
migrations.set('journeymap', new JourneyMapMigration())
migrations.set('generic-copy', new GenericCopyMigration())
migrations.set('generic-delete', new GenericDeleteMigration())

// ─── Adaptadores de puerto ────────────────────────────────────────────────────

function buildModUrlResolver(curseForgeApiKey?: string): ModUrlResolverPort {
  return {
    async getDownloadUrl(mod: ManifestMod): Promise<string> {
      if (mod.source === 'local') {
        if (!mod.downloadUrl) throw new Error(`Mod local sin downloadUrl: ${mod.filename}`)
        return mod.downloadUrl
      }
      if (mod.source === 'modrinth') {
        const version = await modrinth.resolve(mod.sourceId, mod.versionId)
        return version.downloadUrl
      }
      if (mod.source === 'curseforge') {
        if (!curseForgeApiKey) throw new Error('Se requiere curseForgeApiKey para CurseForge')
        const cf = new CurseForgeModSource(curseForgeApiKey)
        const version = await cf.resolve(mod.sourceId, mod.versionId)
        return version.downloadUrl
      }
      throw new Error(`Fuente desconocida: ${mod.source}`)
    },
  }
}

const downloader: DownloaderPort = {
  download: (url, destPath, onProgress) =>
    fs.downloadFile(url, destPath, { ...(onProgress ? { onProgress } : {}) }),
  fileMatchesSha256: (filePath, sha256) => fs.fileMatchesSha256(filePath, sha256),
}

// ─── Registro de handlers ─────────────────────────────────────────────────────

export function registerUpdateSystemIpcHandlers(): void {
  ipcMain.handle(
    IPC.MODPACK.INSTALL,
    async (_, params: InstallModpackParams): Promise<InstallModpackResult> => {
      const resolver = buildModUrlResolver(
        // CurseForge API key opcional en params; no está en los tipos base aún — se ignora aquí
        undefined,
      )
      const useCase = new InstallModpackUseCase(fs, resolver, downloader)
      return useCase.execute({
        manifest: params.manifest,
        instancePath: params.instancePath,
      })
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
