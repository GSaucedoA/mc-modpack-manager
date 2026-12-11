import { useCallback, useEffect, useRef, useState } from 'react'

export interface GitHubDeviceCodeView {
  userCode: string
  verificationUri: string
  expiresAt: number
}

/**
 * Inicio de sesión con GitHub por device flow: la app muestra un código, el
 * usuario lo escribe en github.com/login/device y GitHub entrega el token.
 */
export function useGitHubDeviceLogin() {
  const [deviceCode, setDeviceCode] = useState<GitHubDeviceCodeView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      void window.api.github.loginCancel()
    }
  }, [])

  /** Devuelve el token, o null si el usuario canceló o falló. */
  const login = useCallback(async (): Promise<string | null> => {
    setError(null)
    setPending(true)
    try {
      const code = await window.api.github.loginStart()
      if (mounted.current) setDeviceCode(code)
      return await window.api.github.loginWait()
    } catch (e) {
      if (mounted.current) setError(describeError(e))
      return null
    } finally {
      if (mounted.current) {
        setPending(false)
        setDeviceCode(null)
      }
    }
  }, [])

  const cancel = useCallback(() => {
    void window.api.github.loginCancel()
  }, [])

  return { login, cancel, deviceCode, pending, error }
}

function describeError(e: unknown): string | null {
  const message = e instanceof Error ? e.message : String(e)
  if (message.includes('cancel')) return null
  if (message.includes('Client ID')) return 'Falta configurar el Client ID de GitHub en la app.'
  if (message.includes('Device Flow')) return 'La app de GitHub no tiene activado el inicio de sesión por código.'
  if (message.includes('caduc')) return 'El código caducó. Vuelve a intentarlo.'
  if (message.includes('rechaz')) return 'Se rechazó el acceso en GitHub.'
  return 'No se pudo conectar con GitHub.'
}
