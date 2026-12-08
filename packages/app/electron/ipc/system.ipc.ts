import { ipcMain, dialog, app, shell } from 'electron'
import { mkdir } from 'fs/promises'
import { IPC } from './types'
import type { LoggerService } from '../infrastructure/LoggerService'
import { ExportDiagnosticsUseCase } from '../application/ExportDiagnosticsUseCase'
import { JavaDetector } from '../infrastructure/JavaDetector'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import { CreateInstanceBackupUseCase } from '../application/CreateInstanceBackupUseCase'

export function registerSystemIpcHandlers(logger: LoggerService, fs: FileSystemAdapter) {
  ipcMain.handle(IPC.SYSTEM.SELECT_FOLDER, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    return result.filePaths[0]
  })

  ipcMain.handle(IPC.SYSTEM.SELECT_FILE, async (_, filters) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: filters
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    return result.filePaths[0]
  })

  ipcMain.handle(IPC.SYSTEM.GET_FILE_HASH, async (_, filePath) => {
    return fs.sha256(filePath)
  })

  ipcMain.handle(IPC.SYSTEM.GET_APP_VERSION, async () => {
    return app.getVersion()
  })

  ipcMain.handle(IPC.SYSTEM.EXPORT_DIAGNOSTICS, async () => {
    const { filePath, canceled } = await dialog.showSaveDialog({
      title: 'Exportar Reporte de Error',
      defaultPath: `diagnostico-mcmm-${Date.now()}.zip`,
      filters: [{ name: 'Archivo ZIP', extensions: ['zip'] }]
    })

    if (canceled || !filePath) return false

    try {
      const useCase = new ExportDiagnosticsUseCase()
      await useCase.execute({
        outputPath: filePath,
        logPath: logger.getLogPath()
      })
      return true
    } catch (error) {
      console.error('Fallo al exportar diagnóstico:', error)
      return false
    }
  })

  ipcMain.handle(IPC.SYSTEM.DETECT_JAVA, async () => {
    const detector = new JavaDetector()
    return detector.detect()
  })

  ipcMain.handle(IPC.SYSTEM.OPEN_EXTERNAL, async (_, url: string) => {
    // Evita que el renderer abra file:// u otros esquemas con el navegador del sistema
    if (new URL(url).protocol !== 'https:') throw new Error(`URL no permitida: ${url}`)
    await shell.openExternal(url)
  })

  ipcMain.handle(IPC.SYSTEM.OPEN_FOLDER, async (_, folderPath: string) => {
    await mkdir(folderPath, { recursive: true })
    const error = await shell.openPath(folderPath)
    if (error) throw new Error(error)
  })

  ipcMain.handle(IPC.SYSTEM.CREATE_BACKUP, async (_, instancePath) => {
    try {
      const useCase = new CreateInstanceBackupUseCase()
      return await useCase.execute(instancePath)
    } catch (error) {
      console.error('Error creando backup:', error)
      return null
    }
  })
}
