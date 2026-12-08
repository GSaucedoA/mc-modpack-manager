import { describe, it, expect, vi } from 'vitest'
import { AxiosError, type AxiosInstance, type AxiosResponse } from 'axios'
import { MinecraftAuthChain } from './MinecraftAuthChain'
import { MinecraftAuthError } from './errors'

function httpError(status: number, data: unknown = {}): AxiosError {
  const error = new AxiosError('request failed')
  error.response = { status, data } as AxiosResponse
  return error
}

const xboxToken = (token: string) => ({ data: { Token: token, DisplayClaims: { xui: [{ uhs: 'user-hash' }] } } })

function buildHttp() {
  const post = vi.fn()
    .mockResolvedValueOnce(xboxToken('xbl-token'))
    .mockResolvedValueOnce(xboxToken('xsts-token'))
    .mockResolvedValueOnce({ data: { access_token: 'mc-token', expires_in: 86400 } })
  const get = vi.fn().mockResolvedValue({ data: { id: 'uuid123', name: 'Steve' } })
  return { http: { post, get } as unknown as AxiosInstance, post, get }
}

describe('MinecraftAuthChain', () => {
  it('should exchange the Microsoft token down to a Minecraft session and profile', async () => {
    const { http, post, get } = buildHttp()

    const result = await new MinecraftAuthChain(http).login('ms-token')

    expect(post.mock.calls[0]?.[1]).toMatchObject({ Properties: { RpsTicket: 'd=ms-token' } })
    expect(post.mock.calls[1]?.[1]).toMatchObject({ Properties: { UserTokens: ['xbl-token'] }, RelyingParty: 'rp://api.minecraftservices.com/' })
    expect(post.mock.calls[2]?.[1]).toEqual({ identityToken: 'XBL3.0 x=user-hash;xsts-token' })
    expect(get.mock.calls[0]?.[1]).toEqual({ headers: { Authorization: 'Bearer mc-token' } })
    expect(result.accessToken).toBe('mc-token')
    expect(result.profile).toEqual({ id: 'uuid123', name: 'Steve' })
    expect(result.expiresAt).toBeGreaterThan(Date.now())
  })

  it.each([
    [2148916233, 'no-xbox-account'],
    [2148916238, 'child-account'],
    [2148916235, 'xbox-region-blocked'],
  ])('should explain XSTS error %s as %s', async (xErr, code) => {
    const { http, post } = buildHttp()
    post.mockReset()
      .mockResolvedValueOnce(xboxToken('xbl-token'))
      .mockRejectedValueOnce(httpError(401, { XErr: xErr }))

    await expect(new MinecraftAuthChain(http).login('ms-token')).rejects.toMatchObject({ code })
  })

  it('should report that Mojang has not approved the app when Minecraft answers 403', async () => {
    const { http, post } = buildHttp()
    post.mockReset()
      .mockResolvedValueOnce(xboxToken('xbl-token'))
      .mockResolvedValueOnce(xboxToken('xsts-token'))
      .mockRejectedValueOnce(httpError(403, { errorMessage: 'Invalid app registration' }))

    const error = await new MinecraftAuthChain(http).login('ms-token').catch(e => e)

    expect(error).toBeInstanceOf(MinecraftAuthError)
    expect(error.code).toBe('app-not-approved')
  })

  it('should reject accounts without a Minecraft profile (game not owned)', async () => {
    const { http, get } = buildHttp()
    get.mockRejectedValue(httpError(404))

    await expect(new MinecraftAuthChain(http).login('ms-token')).rejects.toMatchObject({ code: 'not-owned' })
  })
})
