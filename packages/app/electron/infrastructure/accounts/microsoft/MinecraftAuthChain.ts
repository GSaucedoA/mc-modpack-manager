import axios, { type AxiosInstance, isAxiosError } from 'axios'
import { MinecraftAuthError } from './errors'

const XBL_URL = 'https://user.auth.xboxlive.com/user/authenticate'
const XSTS_URL = 'https://xsts.auth.xboxlive.com/xsts/authorize'
const MC_LOGIN_URL = 'https://api.minecraftservices.com/authentication/login_with_xbox'
const MC_PROFILE_URL = 'https://api.minecraftservices.com/minecraft/profile'

/** Códigos XErr que devuelve XSTS cuando la cuenta no puede usar Xbox Live */
const XSTS_ERRORS: Record<number, 'no-xbox-account' | 'child-account' | 'xbox-region-blocked'> = {
  2148916233: 'no-xbox-account',
  2148916235: 'xbox-region-blocked',
  2148916236: 'child-account', // verificación de adulto (Corea del Sur)
  2148916237: 'child-account',
  2148916238: 'child-account',
}

export interface MinecraftLogin {
  accessToken: string
  /** Epoch en milisegundos */
  expiresAt: number
  profile: { id: string; name: string }
}

interface XboxTokenResponse {
  Token: string
  DisplayClaims: { xui: Array<{ uhs: string }> }
}

/**
 * Cadena Microsoft → Xbox Live → XSTS → Minecraft Services.
 * Tener perfil de Minecraft (200 en /minecraft/profile) es la prueba de que la cuenta tiene el juego.
 */
export class MinecraftAuthChain {
  constructor(private readonly http: AxiosInstance = axios.create({ timeout: 30_000 })) {}

  async login(microsoftAccessToken: string): Promise<MinecraftLogin> {
    const xbl = await this.xboxLiveToken(microsoftAccessToken)
    const xsts = await this.xstsToken(xbl.Token)
    const userHash = xsts.DisplayClaims.xui[0]?.uhs ?? xbl.DisplayClaims.xui[0]?.uhs
    if (!userHash) throw new MinecraftAuthError('unknown', 'Xbox no devolvió el hash de usuario')

    const minecraft = await this.minecraftToken(userHash, xsts.Token)
    const profile = await this.profile(minecraft.accessToken)
    return { ...minecraft, profile }
  }

  private async xboxLiveToken(microsoftAccessToken: string): Promise<XboxTokenResponse> {
    const { data } = await this.post<XboxTokenResponse>(XBL_URL, {
      Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${microsoftAccessToken}` },
      RelyingParty: 'http://auth.xboxlive.com',
      TokenType: 'JWT',
    })
    return data
  }

  private async xstsToken(xblToken: string): Promise<XboxTokenResponse> {
    try {
      const { data } = await this.http.post<XboxTokenResponse>(XSTS_URL, {
        Properties: { SandboxId: 'RETAIL', UserTokens: [xblToken] },
        RelyingParty: 'rp://api.minecraftservices.com/',
        TokenType: 'JWT',
      }, { headers: { Accept: 'application/json' } })
      return data
    } catch (error) {
      const xErr = isAxiosError(error) ? (error.response?.data as { XErr?: number } | undefined)?.XErr : undefined
      const code = xErr ? XSTS_ERRORS[xErr] : undefined
      if (code) throw new MinecraftAuthError(code)
      throw toAuthError(error, 'XSTS')
    }
  }

  private async minecraftToken(userHash: string, xstsToken: string): Promise<Omit<MinecraftLogin, 'profile'>> {
    try {
      const { data } = await this.http.post<{ access_token: string; expires_in: number }>(MC_LOGIN_URL, {
        identityToken: `XBL3.0 x=${userHash};${xstsToken}`,
      })
      return { accessToken: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 }
    } catch (error) {
      // Sin aprobación de Mojang la app recibe 403 en este paso
      if (isAxiosError(error) && error.response?.status === 403) throw new MinecraftAuthError('app-not-approved')
      throw toAuthError(error, 'Minecraft')
    }
  }

  private async profile(minecraftAccessToken: string): Promise<{ id: string; name: string }> {
    try {
      const { data } = await this.http.get<{ id: string; name: string }>(MC_PROFILE_URL, {
        headers: { Authorization: `Bearer ${minecraftAccessToken}` },
      })
      return { id: data.id, name: data.name }
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) throw new MinecraftAuthError('not-owned')
      throw toAuthError(error, 'perfil de Minecraft')
    }
  }

  private async post<T>(url: string, body: unknown) {
    try {
      return await this.http.post<T>(url, body, { headers: { Accept: 'application/json' } })
    } catch (error) {
      throw toAuthError(error, 'Xbox Live')
    }
  }
}

function toAuthError(error: unknown, step: string): MinecraftAuthError {
  const status = isAxiosError(error) ? error.response?.status : undefined
  const reason = error instanceof Error ? error.message : String(error)
  return new MinecraftAuthError('unknown', `${step}: ${status ?? reason}`)
}
