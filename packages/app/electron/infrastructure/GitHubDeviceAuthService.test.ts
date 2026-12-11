import { describe, it, expect, vi } from 'vitest'
import { GitHubDeviceAuthService, GitHubDeviceAuthError, GITHUB_SCOPE } from './GitHubDeviceAuthService'
import type { FormPost } from './GitHubDeviceAuthService'

const DEVICE_RESPONSE = {
  device_code: 'dev-123',
  user_code: 'WDJB-MJHT',
  verification_uri: 'https://github.com/login/device',
  expires_in: 900,
  interval: 5,
}

function makeService(tokenResponses: Array<Record<string, unknown>>, opts: { clientId?: string; now?: () => number } = {}) {
  const calls: Array<{ url: string; body: Record<string, string> }> = []
  const queue = [...tokenResponses]
  const post: FormPost = vi.fn(async (url, body) => {
    calls.push({ url, body })
    if (url.endsWith('/login/device/code')) return DEVICE_RESPONSE
    return queue.shift() ?? { error: 'authorization_pending' }
  })
  const sleeps: number[] = []
  const sleep = vi.fn(async (ms: number) => { sleeps.push(ms) })
  const service = new GitHubDeviceAuthService({
    clientId: opts.clientId ?? 'client-abc',
    post,
    sleep,
    now: opts.now ?? (() => 1_000),
  })
  return { service, calls, sleeps }
}

async function expectCode(promise: Promise<unknown>, code: string) {
  const error = await promise.catch(e => e)
  expect(error).toBeInstanceOf(GitHubDeviceAuthError)
  expect((error as GitHubDeviceAuthError).code).toBe(code)
}

describe('GitHubDeviceAuthService', () => {
  it('pide el código solo con el client_id y el scope, sin secreto', async () => {
    const { service, calls } = makeService([])
    const info = await service.start()

    expect(info).toEqual({
      userCode: 'WDJB-MJHT',
      verificationUri: 'https://github.com/login/device',
      expiresAt: 1_000 + 900_000,
    })
    expect(calls[0]).toEqual({
      url: 'https://github.com/login/device/code',
      body: { client_id: 'client-abc', scope: GITHUB_SCOPE },
    })
  })

  it('no arranca sin Client ID', async () => {
    const { service, calls } = makeService([], { clientId: '' })
    await expectCode(service.start(), 'missing-client-id')
    expect(calls).toHaveLength(0)
  })

  it('avisa cuando la OAuth App no tiene activado el device flow', async () => {
    const post: FormPost = async () => ({ error: 'device_flow_disabled' })
    const service = new GitHubDeviceAuthService({ clientId: 'c', post, sleep: async () => {} })
    await expectCode(service.start(), 'device-flow-disabled')
  })

  it('espera mientras la autorización está pendiente y devuelve el token', async () => {
    const { service, calls, sleeps } = makeService([
      { error: 'authorization_pending' },
      { access_token: 'gho_token' },
    ])
    await service.start()

    await expect(service.waitForToken()).resolves.toBe('gho_token')
    expect(sleeps).toEqual([5_000, 5_000])
    const tokenCalls = calls.filter(c => c.url.endsWith('/login/oauth/access_token'))
    expect(tokenCalls).toHaveLength(2)
    for (const call of tokenCalls) {
      expect(call.body).toEqual({
        client_id: 'client-abc',
        device_code: 'dev-123',
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      })
      expect(call.body).not.toHaveProperty('client_secret')
    }
  })

  it('espera más cuando GitHub pide slow_down', async () => {
    const { service, sleeps } = makeService([
      { error: 'slow_down', interval: 10 },
      { access_token: 'gho_token' },
    ])
    await service.start()
    await service.waitForToken()
    expect(sleeps).toEqual([5_000, 10_000])
  })

  it('falla si el usuario rechaza el acceso', async () => {
    const { service } = makeService([{ error: 'access_denied' }])
    await service.start()
    await expectCode(service.waitForToken(), 'denied')
  })

  it('falla si el código caduca', async () => {
    let time = 1_000
    const { service } = makeService([], { now: () => time })
    await service.start()
    time = 1_000 + 900_000
    await expectCode(service.waitForToken(), 'expired')
  })

  it('cancelar detiene la espera', async () => {
    const { service } = makeService([])
    await service.start()
    const waiting = service.waitForToken()
    service.cancel()
    await expectCode(waiting, 'cancelled')
  })

  it('no espera token si no se pidió un código antes', async () => {
    const { service } = makeService([])
    await expectCode(service.waitForToken(), 'no-pending-login')
  })
})
