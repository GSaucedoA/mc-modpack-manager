import { ipcMain, dialog } from 'electron'
import { IPC } from './types'

export function registerSystemIpcHandlers() {
  ipcMain.handle(IPC.SYSTEM.SELECT_FOLDER, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    return result.filePaths[0]
  })
}
