import { describe, it, expect, vi } from 'vitest'
import { get } from 'http'
import { AxiosError, type AxiosInstance, type AxiosResponse } from 'axios'
import { MicrosoftOAuthClient } from './MicrosoftOAuthClient'

function visit(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    get(url, res => {
      res.resume()
      resolve(res.statusCode ?? 0)
    }).on('error', reject)
  })
}

function buildClient() {
  let authorizeUrl = ''
  const post = vi.fn().mockResolvedValue({ data: { access_token: 'ms-access', refresh_token: 'ms-refresh' } })
  const client = new MicrosoftOAuthClient({
    clientId: 'client-123',
    openBrowser: async url => { authorizeUrl = url },
    http: { post } as unknown as AxiosInstance,
  })
  return { client, post, authorizeUrl: () => authorizeUrl }
}

async function waitForBrowser(authorizeUrl: () => string): Promise<URL> {
  for (let i = 0; i < 50 && !authorizeUrl(); i++) await new Promise(r => setTimeout(r, 10))
  return new URL(authorizeUrl())
}

describe('MicrosoftOAuthClient', () => {
  it('should ask for Xbox sign-in with PKCE and no client secret', async () => {
    const { client, post, authorizeUrl } = buildClient()

    const login = client.login()
    const url = await waitForBrowser(authorizeUrl)
    const redirect = url.searchParams.get('redirect_uri')!
    await visit(`${redirect}/?code=auth-code&state=${url.searchParams.get('state')}`)
    const tokens = await login

    expect(url.origin + url.pathname).toBe('https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize')
    expect(url.searchParams.get('scope')).toBe('XboxLive.signin offline_access')
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(redirect).toMatch(/^http:\/\/localhost:\d+$/)

    const body = new URLSearchParams(post.mock.calls[0]?.[1] as string)
    expect(body.get('grant_type')).toBe('authorization_code')
    expect(body.get('code')).toBe('auth-code')
    expect(body.get('code_verifier')).toBeTruthy()
    expect(body.has('client_secret')).toBe(false)
    expect(tokens).toEqual({ accessToken: 'ms-access', refreshToken: 'ms-refresh' })
  })

  it('should reject a callback with the wrong state', async () => {
    const { client, authorizeUrl } = buildClient()

    const login = client.login().catch(e => e)
    const url = await waitForBrowser(authorizeUrl)
    await visit(`${url.searchParams.get('redirect_uri')}/?code=x&state=forged`)

    expect(await login).toMatchObject({ code: 'cancelled' })
  })

  it('should treat a denied consent as cancelled', async () => {
    const { client, authorizeUrl } = buildClient()

    const login = client.login().catch(e => e)
    const url = await waitForBrowser(authorizeUrl)
    await visit(`${url.searchParams.get('redirect_uri')}/?error=access_denied&state=${url.searchParams.get('state')}`)

    expect(await login).toMatchObject({ code: 'cancelled' })
  })

  it('should report an expired session when the refresh token is rejected', async () => {
    const { client, post } = buildClient()
    const error = new AxiosError('bad request')
    error.response = { status: 400, data: { error: 'invalid_grant' } } as AxiosResponse
    post.mockRejectedValue(error)

    await expect(client.refresh('old')).rejects.toMatchObject({ code: 'session-expired' })
  })
})
