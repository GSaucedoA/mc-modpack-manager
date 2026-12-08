import { useCallback, useEffect, useState } from 'react'
import type { AccountActionResult, AccountsOverview } from '../types'

const EMPTY: AccountsOverview = { accounts: [], activeAccountId: null, offlineUnlocked: false }

export function useAccounts() {
  const [overview, setOverview] = useState<AccountsOverview>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.api.account.overview().then(setOverview).catch(() => setOverview(EMPTY))
  }, [])

  const run = useCallback(async (action: () => Promise<AccountActionResult>): Promise<boolean> => {
    setBusy(true)
    setError(null)
    try {
      const result = await action()
      if (result.ok) setOverview(result.overview)
      else setError(result.message)
      return result.ok
    } finally {
      setBusy(false)
    }
  }, [])

  return {
    overview,
    busy,
    error,
    clearError: () => setError(null),
    loginMicrosoft: () => run(() => window.api.account.loginMicrosoft()),
    addOffline: (username: string) => run(() => window.api.account.addOffline(username)),
    setActive: (accountId: string) => run(() => window.api.account.setActive(accountId)),
    remove: (accountId: string) => run(() => window.api.account.remove(accountId)),
  }
}
