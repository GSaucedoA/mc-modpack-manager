import { join } from 'path'
import { existsSync } from 'fs'
import type { FileMigration, MigrationContext } from '@mc-modpack-manager/shared'
import { FileSystemAdapter } from '../FileSystemAdapter'

/**
 * Migra los datos de JourneyMap cuando cambia la IP del servidor.
 *
 * JourneyMap guarda waypoints y mapa en:
 *   {instance}/journeymap/data/mp/{server_ip_port}/
 *
 * Al cambiar la IP, JourneyMap crea una carpeta nueva y la vieja queda ignorada.
 * Esta migración copia la carpeta antigua a la nueva IP antes de que el jugador abra el juego.
 *
 * Caso especial: si el servidor regeneró su config (World ID cambia), la carpeta recibe
 * un nombre UUID alfanumérico. En ese caso se usa la carpeta más reciente como fallback.
 */
export class JourneyMapMigration implements FileMigration {
  readonly id = 'journeymap'
  readonly displayName = 'JourneyMap'

  private readonly fs = new FileSystemAdapter()

  async canApply(context: MigrationContext): Promise<boolean> {
    if (!context.oldServerIp || !context.newServerIp) return false
    if (context.oldServerIp === context.newServerIp) return false

    const mpDir = this.getMpDir(context.instancePath)
    if (!existsSync(mpDir)) return false

    const source = await this.findSourceDir(mpDir, context.oldServerIp)
    return source !== null
  }

  async backup(context: MigrationContext, backupPath: string): Promise<void> {
    if (!context.oldServerIp) return

    const mpDir = this.getMpDir(context.instancePath)
    if (!existsSync(mpDir)) return

    const source = await this.findSourceDir(mpDir, context.oldServerIp)
    if (!source) return

    await this.fs.copyDir(source, join(backupPath, 'journeymap-mp'))
  }

  async apply(context: MigrationContext): Promise<void> {
    if (!context.oldServerIp || !context.newServerIp) {
      throw new Error('JourneyMapMigration requiere oldServerIp y newServerIp en el contexto')
    }

    const mpDir = this.getMpDir(context.instancePath)
    const source = await this.findSourceDir(mpDir, context.oldServerIp)

    if (!source) {
      throw new Error(
        `No se encontró carpeta de JourneyMap para la IP antigua: ${context.oldServerIp}`,
      )
    }

    // Normaliza la IP para usarla como nombre de carpeta (reemplaza : por _)
    const destName = sanitizeIpForPath(context.newServerIp)
    const dest = join(mpDir, destName)

    // Si ya existe el destino, no sobreescribir (el jugador ya tiene datos ahí)
    if (existsSync(dest)) return

    await this.fs.copyDir(source, dest)
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  private getMpDir(instancePath: string): string {
    return join(instancePath, 'journeymap', 'data', 'mp')
  }

  /**
   * Busca la carpeta de datos del servidor en el directorio mp/.
   * Primero intenta el nombre basado en la IP conocida; si no existe, busca
   * la subcarpeta más reciente como fallback (caso UUID tras regeneración del servidor).
   */
  private async findSourceDir(mpDir: string, serverIp: string): Promise<string | null> {
    if (!existsSync(mpDir)) return null

    // Intento exacto con la IP conocida
    const exactName = sanitizeIpForPath(serverIp)
    const exactPath = join(mpDir, exactName)
    if (existsSync(exactPath)) return exactPath

    // Fallback: la subcarpeta modificada más recientemente
    const dirs = await this.fs.listDirs(mpDir)
    if (dirs.length === 0) return null

    let newest: { path: string; mtime: Date } | null = null
    for (const dir of dirs) {
      const dirPath = join(mpDir, dir)
      const mtime = await this.fs.modifiedAt(dirPath)
      if (!mtime) continue
      if (!newest || mtime > newest.mtime) {
        newest = { path: dirPath, mtime }
      }
    }

    return newest?.path ?? null
  }
}

/** Reemplaza los ':' de la IP por '_' para que sea un nombre de carpeta válido en Windows. */
function sanitizeIpForPath(ip: string): string {
  return ip.replace(/:/g, '_')
}
