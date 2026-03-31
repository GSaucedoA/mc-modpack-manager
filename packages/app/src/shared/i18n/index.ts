import { createContext, useContext, type ReactNode, createElement } from 'react'
import esLocale from './locales/es'

type Locale = typeof esLocale

function resolveKey(obj: Record<string, unknown>, key: string, params?: Record<string, string>): string {
  const parts = key.split('.')
  let current: unknown = obj
  for (const part of parts) {
    if (typeof current !== 'object' || current === null) return key
    current = (current as Record<string, unknown>)[part]
  }
  if (typeof current !== 'string') return key
  if (!params) return current
  return current.replace(/\{\{(\w+)\}\}/g, (_, k) => params[k] ?? `{{${k}}}`)
}

interface I18nContextValue {
  t: (key: string, params?: Record<string, string>) => string
  locale: string
}

const I18nContext = createContext<I18nContextValue | null>(null)

interface I18nProviderProps {
  children: ReactNode
}

export function I18nProvider({ children }: I18nProviderProps) {
  const t = (key: string, params?: Record<string, string>) =>
    resolveKey(esLocale as unknown as Record<string, unknown>, key, params)

  return createElement(I18nContext.Provider, { value: { t, locale: 'es' } }, children)
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n debe usarse dentro de I18nProvider')
  return ctx
}
