import { appendFileSync, mkdirSync, existsSync } from 'fs'
import { join } from 'path'

export class LoggerService {
  private logPath: string

  constructor(userDataPath: string) {
    const logsDir = join(userDataPath, 'logs')
    if (!existsSync(logsDir)) {
      mkdirSync(logsDir, { recursive: true })
    }
    this.logPath = join(logsDir, 'app.log')
  }

  info(message: string, context?: any): void {
    this.log('INFO', message, context)
  }

  warn(message: string, context?: any): void {
    this.log('WARN', message, context)
  }

  error(message: string, error?: any): void {
    const errorMsg = error instanceof Error ? error.stack || error.message : JSON.stringify(error)
    this.log('ERROR', message, errorMsg)
  }

  private log(level: string, message: string, context?: any): void {
    const timestamp = new Date().toISOString()
    const contextStr = context ? ` | Context: ${typeof context === 'object' ? JSON.stringify(context) : context}` : ''
    const line = `[${timestamp}] [${level}] ${message}${contextStr}\n`

    try {
      appendFileSync(this.logPath, line, 'utf-8')
      // También imprimir en la consola real de Node para desarrollo
      if (level === 'ERROR') {
        console.error(line.trim())
      } else {
        console.log(line.trim())
      }
    } catch (err) {
      process.stderr.write(`Fallo al escribir en el log: ${err}\n`)
    }
  }

  getLogPath(): string {
    return this.logPath
  }

  /** Redirige console.log y console.error al logger */
  hookConsole(): void {
    const originalLog = console.log
    const originalError = console.error
    const originalWarn = console.warn

    console.log = (...args: any[]) => {
      this.info(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '))
      // originalLog.apply(console, args) // Ya lo hacemos en this.log()
    }

    console.error = (...args: any[]) => {
      this.error(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '))
    }

    console.warn = (...args: any[]) => {
      this.warn(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '))
    }
  }
}
