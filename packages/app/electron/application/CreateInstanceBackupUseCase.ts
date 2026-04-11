import { join, basename } from 'path'
import { mkdir } from 'fs/promises'
import { existsSync, readdirSync } from 'fs'
import AdmZip from 'adm-zip'

export class CreateInstanceBackupUseCase {
  async execute(instancePath: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backupFileName = `full-backup-${timestamp}.zip`
    const backupsDir = join(instancePath, 'backups')
    const outputPath = join(backupsDir, backupFileName)

    if (!existsSync(backupsDir)) {
      await mkdir(backupsDir, { recursive: true })
    }

    try {
      const zip = new AdmZip()
      
      // Leer directorio raíz de la instancia
      const entries = readdirSync(instancePath, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = join(instancePath, entry.name)
        
        // EXCLUIR la carpeta de backups propia para evitar redundancia infinita
        if (entry.name === 'backups') continue

        if (entry.isDirectory()) {
          zip.addLocalFolder(fullPath, entry.name)
        } else {
          zip.addLocalFile(fullPath)
        }
      }

      zip.writeZip(outputPath)
      return outputPath
    } catch (error) {
      throw new Error(`Fallo al crear backup: ${error instanceof Error ? error.message : 'Error desconocido'}`)
    }
  }
}
