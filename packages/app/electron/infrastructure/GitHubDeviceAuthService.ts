import axios from 'axios'

/**
 * Inicio de sesión con GitHub por "device flow" (RFC 8628).
 *
 * La app solo usa el Client ID de su OAuth App, que es público. No hay secreto
 * de cliente en el código ni en el instalador: GitHub entrega el token cuando
 * el usuario escribe el código en github.com/login/device con su propia sesión.
 *
 * Scope `repo`: el panel del creador crea el repo del modpack como privado y
 * publica releases ahí, y los jugadores descargan el manifest de ese repo.
 * Las OAuth Apps de GitHub no tienen un permiso más estrecho que dé acceso a
 * repos privados (`public_repo` solo cubre repos públicos).
 */
export const GITHUB_SCOPE = 'repo'

const DEVICE_CODE_URL = 'https://github.com/login/device/code'
const ACCESS_TOKEN_URL = 'https://github.com/login/oauth/access_token'
const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code'

export interface DeviceCodeInfo {
  /** Código que el usuario escribe en GitHub, por ejemplo "WDJB-MJHT" */
  userCode: string
  /** Página de GitHub donde se escribe el código */
  verificationUri: string
  /** Momento (ms desde epoch) en que el código deja de valer */
  expiresAt: number
}

export type GitHubDeviceAuthErrorCode =
  | 'missing-client-id'
  | 'device-flow-disabled'
  | 'expired'
  | 'denied'
  | 'cancelled'
  | 'no-pending-login'
  | 'unexpected'

export class GitHubDeviceAuthError extends Error {
  constructor(
    readonly code: GitHubDeviceAuthErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'GitHubDeviceAuthError'
  }
}

export type FormPost = (url: string, body: Record<string, string>) => Promise<Record<string, unknown>>

export interface GitHubDeviceAuthDeps {
  clientId: string
  post?: FormPost
  sleep?: (ms: number) => Promise<void>
  now?: () => number
}

interface PendingLogin {
  deviceCode: string
  intervalMs: number
  expiresAt: number
  cancelled: boolean
}

const defaultPost: FormPost = async (url, body) => {
  const { data } = await axios.post<Record<string, unknown>>(url, new URLSearchParams(body).toString(), {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  })
  return data
}

const defaultSleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

export class GitHubDeviceAuthService {
  private readonly clientId: string
  private readonly post: FormPost
  private readonly sleep: (ms: number) => Promise<void>
  private readonly now: () => number
  private pending: PendingLogin | null = null

  constructor(deps: GitHubDeviceAuthDeps) {
    this.clientId = deps.clientId
    this.post = deps.post ?? defaultPost
    this.sleep = deps.sleep ?? defaultSleep
    this.now = deps.now ?? Date.now
  }

  /** Pide a GitHub un código para mostrarlo al usuario. El device_code nunca sale del proceso principal. */
  async start(): Promise<DeviceCodeInfo> {
    if (!this.clientId) {
      throw new GitHubDeviceAuthError('missing-client-id', 'Falta el Client ID de la OAuth App de GitHub.')
    }
    this.cancel()

    const data = await this.post(DEVICE_CODE_URL, { client_id: this.clientId, scope: GITHUB_SCOPE })
    if (data['error'] === 'device_flow_disabled') {
      throw new GitHubDeviceAuthError(
        'device-flow-disabled',
        'La OAuth App de GitHub no tiene activado "Enable Device Flow".',
      )
    }

    const deviceCode = asString(data['device_code'])
    const userCode = asString(data['user_code'])
    const verificationUri = asString(data['verification_uri'])
    const expiresIn = asNumber(data['expires_in'])
    if (!deviceCode || !userCode || !verificationUri || !expiresIn) {
      throw new GitHubDeviceAuthError('unexpected', 'GitHub no devolvió un código de dispositivo válido.')
    }

    const expiresAt = this.now() + expiresIn * 1000
    this.pending = {
      deviceCode,
      intervalMs: (asNumber(data['interval']) ?? 5) * 1000,
      expiresAt,
      cancelled: false,
    }
    return { userCode, verificationUri, expiresAt }
  }

  /** Espera a que el usuario autorice en GitHub y devuelve el token de acceso. */
  async waitForToken(): Promise<string> {
    const pending = this.pending
    if (!pending) {
      throw new GitHubDeviceAuthError('no-pending-login', 'No hay un inicio de sesión de GitHub en curso.')
    }

    try {
      for (;;) {
        await this.sleep(pending.intervalMs)
        if (pending.cancelled) {
          throw new GitHubDeviceAuthError('cancelled', 'Se canceló el inicio de sesión con GitHub.')
        }
        if (this.now() >= pending.expiresAt) {
          throw new GitHubDeviceAuthError('expired', 'El código de GitHub caducó. Vuelve a intentarlo.')
        }

        const data = await this.post(ACCESS_TOKEN_URL, {
          client_id: this.clientId,
          device_code: pending.deviceCode,
          grant_type: DEVICE_GRANT,
        })

        const token = asString(data['access_token'])
        if (token) return token

        switch (data['error']) {
          case 'authorization_pending':
            continue
          case 'slow_down':
            // GitHub pide esperar 5 s más entre consultas
            pending.intervalMs = (asNumber(data['interval']) ?? pending.intervalMs / 1000 + 5) * 1000
            continue
          case 'expired_token':
            throw new GitHubDeviceAuthError('expired', 'El código de GitHub caducó. Vuelve a intentarlo.')
          case 'access_denied':
            throw new GitHubDeviceAuthError('denied', 'Se rechazó el acceso en GitHub.')
          default:
            throw new GitHubDeviceAuthError('unexpected', 'GitHub no entregó el token de acceso.')
        }
      }
    } finally {
      if (this.pending === pending) this.pending = null
    }
  }

  cancel(): void {
    if (this.pending) {
      this.pending.cancelled = true
      this.pending = null
    }
  }
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}
