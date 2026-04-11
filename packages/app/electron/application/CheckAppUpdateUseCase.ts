import { autoUpdater } from 'electron-updater'

export interface AppUpdateInfo {
  version: string
  releaseDate: string
  releaseNotes?: string
}

export class CheckAppUpdateUseCase {
  constructor() {
    // Configuración inicial de autoUpdater
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = true
  }

  async execute(): Promise<AppUpdateInfo | null> {
    try {
      const result = await autoUpdater.checkForUpdates()
      
      if (!result || !result.updateInfo) {
        return null
      }

      return {
        version: result.updateInfo.version,
        releaseDate: result.updateInfo.releaseDate,
        releaseNotes: typeof result.updateInfo.releaseNotes === 'string' 
          ? result.updateInfo.releaseNotes 
          : undefined
      }
    } catch (error) {
      console.error('Error al buscar actualizaciones de la app:', error)
      return null
    }
  }

  async download(): Promise<void> {
    await autoUpdater.downloadUpdate()
  }

  async install(): Promise<void> {
    autoUpdater.quitAndInstall()
  }
}
