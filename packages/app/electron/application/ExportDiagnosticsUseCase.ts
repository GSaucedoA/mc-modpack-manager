import { join } from 'path'
import { tmpdir } from 'os'
import { copyFile, readFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import AdmZip from 'adm-zip'
import { app } from 'electron'

export interface ExportDiagnosticsParams {
  outputPath: string
  logPath: string
}

export class ExportDiagnosticsUseCase {
  async execute(params: ExportDiagnosticsParams): Promise<void> {
    const { outputPath, logPath } = params
    const zip = new AdmZip()

    // 1. Añadir el log de la aplicación
    if (existsSync(logPath)) {
      zip.addLocalFile(logPath)
    }

    // 2. Añadir información básica del sistema y app
    const info = {
      appVersion: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      electronVersion: process.versions.electron,
      timestamp: new Date().toISOString(),
    }
    zip.addFile('system-info.json', Buffer.from(JSON.stringify(info, null, 2), 'utf8'))

    // 3. Escribir el ZIP al destino seleccionado por el usuario
    zip.writeZip(outputPath)
  }
}
