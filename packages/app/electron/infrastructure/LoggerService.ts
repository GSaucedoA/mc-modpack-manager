import { appendFileSync, mkdirSync, existsSync } from 'fs'
import { join } from 'path'

export class LoggerService {
  private logPath: string
  private originalConsole = {
    log: console.log,
    error: console.error,
    warn: console.warn
  }

  constructor(userDataPath: string) {
    const logsDir = join(userDataPath, 'logs')
    if (!existsSync(logsDir)) {
      mkdirSync(logsDir, { recursive: true })
    }
    this.logPath = join(logsDir, 'app.log')
  }

  info(message: string, context?: unknown): void {
    this.log('INFO', message, context)
  }

  warn(message: string, context?: unknown): void {
    this.log('WARN', message, context)
  }

  error(message: string, error?: unknown): void {
    const errorMsg = error instanceof Error ? error.stack || error.message : JSON.stringify(error)
    this.log('ERROR', message, errorMsg)
  }

  private log(level: string, message: string, context?: unknown): void {
    const timestamp = new Date().toISOString()
    const contextStr = context ? ` | Context: ${typeof context === 'object' ? JSON.stringify(context) : context}` : ''
    const line = `[${timestamp}] [${level}] ${message}${contextStr}\n`

    try {
      appendFileSync(this.logPath, line, 'utf-8')
      // Imprimir en la consola real de forma segura
      if (level === 'ERROR') {
        process.stderr.write(line)
      } else {
        process.stdout.write(line)
      }
    } catch (err) {
      // Si falla el log, no podemos hacer mucho más que escribir en stderr directamente
      process.stderr.write(`Error crítico escribiendo log: ${err}\n`)
    }
  }

  getLogPath(): string {
    return this.logPath
  }
}
