import { createHash, randomBytes } from 'crypto'
import { createServer, type Server } from 'http'
import type { AddressInfo } from 'net'
import axios, { type AxiosInstance, isAxiosError } from 'axios'
import { MinecraftAuthError } from './errors'

const AUTHORITY = 'https://login.microsoftonline.com/consumers/oauth2/v2.0'
const SCOPE = 'XboxLive.signin offline_access'
const LOGIN_TIMEOUT_MS = 5 * 60 * 1000

export interface MicrosoftTokens {
  accessToken: string
  refreshToken: string
}

export interface MicrosoftOAuthOptions {
  clientId: string
  /** Abre la URL en el navegador del sistema (shell.openExternal) */
  openBrowser: (url: string) => Promise<void>
  http?: AxiosInstance
}

/**
 * OAuth 2.0 con PKCE para apps de escritorio: sin secreto de cliente.
 * Microsoft redirige a http://localhost:<puerto>; el puerto lo elige el sistema en cada login.
 */
export class MicrosoftOAuthClient {
  private readonly http: AxiosInstance

  constructor(private readonly options: MicrosoftOAuthOptions) {
    this.http = options.http ?? axios.create({ timeout: 30_000 })
  }

  async login(): Promise<MicrosoftTokens> {
    const verifier = base64Url(randomBytes(32))
    const challenge = base64Url(createHash('sha256').update(verifier).digest())
    const state = base64Url(randomBytes(16))

    const { code, redirectUri } = await this.waitForAuthorizationCode(challenge, state)
    return this.requestTokens({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: verifier })
  }

  async refresh(refreshToken: string): Promise<MicrosoftTokens> {
    try {
      return await this.requestTokens({ grant_type: 'refresh_token', refresh_token: refreshToken })
    } catch (error) {
      // invalid_grant: el refresh token caducó o se revocó
      if (isAxiosError(error) && error.response?.status === 400) throw new MinecraftAuthError('session-expired')
      throw error
    }
  }

  buildAuthorizeUrl(redirectUri: string, challenge: string, state: string): string {
    const params = new URLSearchParams({
      client_id: this.options.clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: SCOPE,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
      prompt: 'select_account',
    })
    return `${AUTHORITY}/authorize?${params.toString()}`
  }

  private async requestTokens(grant: Record<string, string>): Promise<MicrosoftTokens> {
    const body = new URLSearchParams({ client_id: this.options.clientId, scope: SCOPE, ...grant })
    const { data } = await this.http.post<{ access_token: string; refresh_token: string }>(
      `${AUTHORITY}/token`,
      body.toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
    )
    return { accessToken: data.access_token, refreshToken: data.refresh_token }
  }

  private waitForAuthorizationCode(challenge: string, state: string): Promise<{ code: string; redirectUri: string }> {
    return new Promise((resolve, reject) => {
      let redirectUri = ''
      const finish = (server: Server, timer: NodeJS.Timeout): void => {
        clearTimeout(timer)
        setTimeout(() => server.close(), 1000)
      }

      const server = createServer((req, res) => {
        const url = new URL(req.url ?? '/', redirectUri)
        if (url.pathname !== '/') {
          res.writeHead(404).end()
          return
        }
        const code = url.searchParams.get('code')
        const ok = Boolean(code) && url.searchParams.get('state') === state
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(resultPage(ok))
        finish(server, timer)
        if (ok && code) resolve({ code, redirectUri })
        else reject(new MinecraftAuthError('cancelled', url.searchParams.get('error') ?? 'respuesta inválida'))
      })

      const timer = setTimeout(() => {
        server.close()
        reject(new MinecraftAuthError('cancelled', 'tiempo de espera agotado'))
      }, LOGIN_TIMEOUT_MS)

      server.on('error', error => {
        clearTimeout(timer)
        reject(error)
      })
      server.listen(0, '127.0.0.1', () => {
        redirectUri = `http://localhost:${(server.address() as AddressInfo).port}`
        this.options.openBrowser(this.buildAuthorizeUrl(redirectUri, challenge, state)).catch(reject)
      })
    })
  }
}

function base64Url(buffer: Buffer): string {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function resultPage(ok: boolean): string {
  const title = ok ? 'Sesión iniciada' : 'No se pudo iniciar sesión'
  const text = ok ? 'Ya puedes cerrar esta pestaña y volver a MCModPackManager.' : 'Vuelve a la app e inténtalo de nuevo.'
  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>${title}</title>
<body style="font-family:system-ui,sans-serif;background:#f6f8fa;color:#1f2328;display:grid;place-items:center;height:100vh;margin:0">
<div style="background:#fff;border:1px solid #d0d7de;border-radius:12px;padding:32px;max-width:380px;text-align:center">
<h1 style="font-size:22px;margin:0 0 8px;color:${ok ? '#1a7f37' : '#cf222e'}">${title}</h1><p style="margin:0;color:#59636e">${text}</p></div></body></html>`
}
