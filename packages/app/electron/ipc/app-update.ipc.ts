import { ipcMain } from 'electron'
import { autoUpdater } from 'electron-updater'
import { IPC } from './types'
import { CheckAppUpdateUseCase } from '../application/CheckAppUpdateUseCase'

export function registerAppUpdateIpcHandlers(): void {
  const useCase = new CheckAppUpdateUseCase()

  ipcMain.handle(IPC.APP_UPDATE.CHECK, async () => {
    return useCase.execute()
  })

  ipcMain.handle(IPC.APP_UPDATE.DOWNLOAD, async () => {
    return useCase.download()
  })

  ipcMain.handle(IPC.APP_UPDATE.INSTALL, async () => {
    return useCase.install()
  })

  // Eventos de progreso de descarga (opcional para feedback en UI)
  autoUpdater.on('download-progress', (progressObj) => {
    // Podríamos enviar este evento al renderer vía webContents.send
    // Pero por ahora lo mantendremos simple
    console.log(`Download progress: ${progressObj.percent}%`)
  })
}
