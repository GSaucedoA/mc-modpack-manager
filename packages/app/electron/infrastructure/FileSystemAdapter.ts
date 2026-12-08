import { createHash } from 'crypto'
import {
  readFile,
  writeFile,
  copyFile,
  mkdir,
  readdir,
  rm,
  rename,
  stat,
} from 'fs/promises'
import { existsSync } from 'fs'
import { join, basename } from 'path'
import axios from 'axios'

export class FileSystemAdapter {
  /** Computa el SHA256 de un archivo en disco. */
  async sha256(filePath: string): Promise<string> {
    const buffer = await readFile(filePath)
    return createHash('sha256').update(buffer).digest('hex')
  }

  /** Retorna true si el archivo existe y su SHA256 coincide con el esperado. */
  async fileMatchesSha256(filePath: string, expectedSha256: string): Promise<boolean> {
    if (!existsSync(filePath)) return false
    const actual = await this.sha256(filePath)
    return actual.toLowerCase() === expectedSha256.toLowerCase()
  }

  /**
   * Compara contra SHA256 (64 hex) o SHA1 (40 hex). Los mods de CurseForge que el jugador
   * descarga a mano solo traen el SHA1 que publica CurseForge.
   */
  async fileMatchesHash(filePath: string, expectedHash: string): Promise<boolean> {
    if (expectedHash.length !== 40) return this.fileMatchesSha256(filePath, expectedHash)
    if (!existsSync(filePath)) return false
    const actual = createHash('sha1').update(await readFile(filePath)).digest('hex')
    return actual.toLowerCase() === expectedHash.toLowerCase()
  }

  /** Asegura que el directorio existe (lo crea recursivamente si no existe). */
  async ensureDir(dirPath: string): Promise<void> {
    await mkdir(dirPath, { recursive: true })
  }

  /** Lista los nombres de archivos en un directorio (sin subdirectorios). */
  async listFiles(dirPath: string): Promise<string[]> {
    if (!existsSync(dirPath)) return []
    const entries = await readdir(dirPath, { withFileTypes: true })
    return entries.filter(e => e.isFile()).map(e => e.name)
  }

  /** Lista los nombres de subdirectorios en un directorio. */
  async listDirs(dirPath: string): Promise<string[]> {
    if (!existsSync(dirPath)) return []
    const entries = await readdir(dirPath, { withFileTypes: true })
    return entries.filter(e => e.isDirectory()).map(e => e.name)
  }

  /** Copia un archivo a un destino. Crea el directorio destino si no existe. */
  async copyFile(src: string, dest: string): Promise<void> {
    await this.ensureDir(join(dest, '..'))
    await copyFile(src, dest)
  }

  /** Mueve (renombra) un archivo o directorio. */
  async move(src: string, dest: string): Promise<void> {
    await this.ensureDir(join(dest, '..'))
    await rename(src, dest)
  }

  /** Elimina un archivo o directorio recursivamente (no lanza si no existe). */
  async remove(targetPath: string): Promise<void> {
    await rm(targetPath, { recursive: true, force: true })
  }

  /** Copia un directorio completo a destino (recursivo). */
  async copyDir(src: string, dest: string): Promise<void> {
    await this.ensureDir(dest)
    const entries = await readdir(src, { withFileTypes: true })

    for (const entry of entries) {
      const srcPath = join(src, entry.name)
      const destPath = join(dest, entry.name)
      if (entry.isDirectory()) {
        await this.copyDir(srcPath, destPath)
      } else {
        await copyFile(srcPath, destPath)
      }
    }
  }

  /** Devuelve la fecha de modificación de un archivo/directorio, o null si no existe. */
  async modifiedAt(targetPath: string): Promise<Date | null> {
    try {
      const s = await stat(targetPath)
      return s.mtime
    } catch {
      return null
    }
  }

  /**
   * Descarga un archivo por HTTP/HTTPS a destDir.
   * Soporta autenticación Bearer para repos privados de GitHub.
   */
  async downloadFile(
    url: string,
    destPath: string,
    options?: { bearerToken?: string; onProgress?: (pct: number) => void },
  ): Promise<void> {
    const headers: Record<string, string> = {}
    if (options?.bearerToken) {
      headers['Authorization'] = `Bearer ${options.bearerToken}`
      headers['Accept'] = 'application/octet-stream'
    }

    const response = await axios.get<ArrayBuffer>(url, {
      responseType: 'arraybuffer',
      headers,
      onDownloadProgress: event => {
        if (event.total && options?.onProgress) {
          options.onProgress(Math.round((event.loaded / event.total) * 100))
        }
      },
    })

    await this.ensureDir(join(destPath, '..'))
    await writeFile(destPath, Buffer.from(response.data))
    options?.onProgress?.(100)
  }

  exists(targetPath: string): boolean {
    return existsSync(targetPath)
  }

  basename(filePath: string): string {
    return basename(filePath)
  }
}
