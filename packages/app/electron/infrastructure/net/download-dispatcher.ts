// Las consultas sueltas (manifiestos) usan el agente por defecto: el retry de undici rechaza su opción throwOnError
import { Agent, interceptors, type Dispatcher } from 'undici'

/**
 * Conexiones para las descargas de Mojang/NeoForge (cientos de archivos chicos).
 * El agente por defecto de @xmcl abre demasiadas conexiones a la vez y en Windows muchas
 * terminan en UND_ERR_CONNECT_TIMEOUT; con pocas conexiones y reintentos la descarga es estable.
 */
const CONNECTIONS_PER_HOST = 6
const CONNECT_TIMEOUT_MS = 30_000
const MAX_RETRIES = 5

const RETRYABLE_ERROR_CODES = [
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_SOCKET',
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EPIPE',
]

export const downloadDispatcher: Dispatcher = new Agent({
  connections: CONNECTIONS_PER_HOST,
  connect: { timeout: CONNECT_TIMEOUT_MS },
}).compose(
  interceptors.retry({ maxRetries: MAX_RETRIES, minTimeout: 500, errorCodes: RETRYABLE_ERROR_CODES }),
  interceptors.redirect({ maxRedirections: 5 }),
)
