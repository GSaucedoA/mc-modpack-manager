import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export interface JavaInfo {
  version: number | null // Versión principal (ej: 8, 17, 21)
  fullVersion: string | null
  valid: boolean
}

export class JavaDetector {
  /**
   * Ejecuta 'java -version' y parsea la salida para extraer la versión principal.
   */
  async detect(): Promise<JavaInfo> {
    try {
      // 'java -version' escribe en stderr por razones históricas
      const { stderr } = await execAsync('java -version')
      return this.parseVersionString(stderr)
    } catch (error) {
      return { version: null, fullVersion: null, valid: false }
    }
  }

  private parseVersionString(output: string): JavaInfo {
    // Buscar patrones como "1.8.0_xxx" o "17.0.x" o "21.x.x"
    // Usualmente: version "17.0.8"
    const match = output.match(/version "([^"]+)"/)
    if (!match || !match[1]) {
      return { version: null, fullVersion: null, valid: false }
    }

    const fullVersion = match[1]
    let majorVersion: number

    if (fullVersion.startsWith('1.')) {
      // Formato antiguo: 1.8.0 -> 8
      majorVersion = parseInt(fullVersion.split('.')[1] || '0', 10)
    } else {
      // Formato nuevo: 17.0.8 -> 17
      majorVersion = parseInt(fullVersion.split('.')[0] || '0', 10)
    }

    return {
      version: majorVersion,
      fullVersion,
      valid: !isNaN(majorVersion) && majorVersion > 0
    }
  }
}
