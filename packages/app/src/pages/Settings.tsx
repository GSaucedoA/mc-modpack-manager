import { useState } from 'react'
import { useI18n } from '../shared/i18n'
import Button from '../shared/components/Button'

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">
      {children}
    </h3>
  )
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-4 border-b border-border last:border-0">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-white">{label}</div>
        {description && <div className="text-xs text-muted mt-0.5 leading-relaxed">{description}</div>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

export default function Settings() {
  const { t } = useI18n()
  const [pat, setPat] = useState('')
  const [patSaved, setPatSaved] = useState(false)
  const [showPat, setShowPat] = useState(false)

  const savePat = () => {
    // Lógica real en feat/github-integration
    setPatSaved(true)
    setTimeout(() => setPatSaved(false), 2500)
  }

  return (
    <div className="max-w-2xl mx-auto px-8 py-8">
      <h1 className="text-2xl font-bold text-white mb-8">{t('settings.title')}</h1>

      {/* Sección: Launcher */}
      <div className="mb-8">
        <SectionTitle>{t('settings.launcher')}</SectionTitle>
        <div className="rounded-xl border border-border bg-surface divide-y divide-border">
          <SettingRow
            label={t('settings.launcher')}
            description={t('settings.launcherDetected')}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm text-white bg-surface-2 border border-border px-3 py-1.5 rounded-lg">
                Launcher Oficial
              </span>
              <Button variant="ghost" size="sm">{t('settings.changeLauncher')}</Button>
            </div>
          </SettingRow>
          <SettingRow
            label={t('settings.instancePath')}
          >
            <span className="text-xs text-muted font-mono bg-surface-2 border border-border px-2 py-1 rounded max-w-[200px] truncate block">
              C:\mcmm-instances\mi-modpack
            </span>
          </SettingRow>
        </div>
      </div>

      {/* Sección: Admin */}
      <div className="mb-8">
        <SectionTitle>{t('settings.adminMode')}</SectionTitle>
        <div className="rounded-xl border border-border bg-surface">
          <div className="p-4 space-y-3">
            <div className="text-sm font-medium text-white">{t('settings.githubPat')}</div>
            <div className="text-xs text-muted leading-relaxed">{t('settings.githubPatDesc')}</div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showPat ? 'text' : 'password'}
                  value={pat}
                  onChange={e => setPat(e.target.value)}
                  placeholder={t('settings.githubPatPlaceholder')}
                  className="w-full px-3 py-2.5 pr-10 rounded-lg bg-surface-2 border border-border text-white placeholder:text-muted/50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPat(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white transition-colors"
                >
                  {showPat ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                    </svg>
                  )}
                </button>
              </div>
              <Button variant="primary" size="md" onClick={savePat} disabled={!pat}>
                {patSaved ? '✓ Guardado' : t('settings.save')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Sección: Info de la app */}
      <div>
        <SectionTitle>{t('settings.appVersion')}</SectionTitle>
        <div className="rounded-xl border border-border bg-surface">
          <SettingRow label={t('settings.appVersion')}>
            <span className="text-sm text-muted font-mono">v0.1.0</span>
          </SettingRow>
        </div>
      </div>
    </div>
  )
}
