import { describe, it, expect } from 'vitest'
import { OfflineAccountProvider, UnknownOfflineAccountError, offlineUuid } from './OfflineAccountProvider'

describe('offlineUuid', () => {
  it('should match the UUID a vanilla server assigns in offline mode', () => {
    // UUID.nameUUIDFromBytes("OfflinePlayer:Notch") en Java
    expect(offlineUuid('Notch')).toBe('b50ad385829d3141a2167e7d7539ba7f')
  })

  it('should be stable for the same name', () => {
    expect(offlineUuid('Steve')).toBe(offlineUuid('Steve'))
  })
})

describe('OfflineAccountProvider', () => {
  it('should return a session for its own account', async () => {
    const provider = new OfflineAccountProvider('Steve')
    const account = await provider.login()

    const session = await provider.getSession(account.id)

    expect(session.account.username).toBe('Steve')
    expect(session.account.type).toBe('offline')
    expect(session.account.ownsGame).toBe(false)
  })

  it('should reject unknown account ids', async () => {
    const provider = new OfflineAccountProvider('Steve')

    await expect(provider.getSession('other')).rejects.toBeInstanceOf(UnknownOfflineAccountError)
  })
})
