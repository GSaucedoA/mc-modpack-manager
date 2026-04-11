import { useState } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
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
        {description && (
          <div className="text-xs text-muted mt-0.5 leading-relaxed">{description}</div>
        )}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

type AuthState = 'idle' | 'logging-in' | 'connected' | 'error'

export default function Settings() {
  const { t } = useI18n()
  const setGithubPat = useModpackStore(s => s.setGithubPat)
  const storedPat = useModpackStore(s => s.githubPat)
  const setCurseForgeApiKey = useModpackStore(s => s.setCurseForgeApiKey)
  const storedCfKey = useModpackStore(s => s.curseForgeApiKey)

  const [cfKey, setCfKey] = useState(storedCfKey ?? '')
  const [showCfKey, setShowCfKey] = useState(false)
  
  const [authState, setAuthState] = useState<AuthState>(storedPat ? 'connected' : 'idle')
  const [userData, setUserData] = useState<{ login: string; avatarUrl: string } | null>(null)

  // Cargar info de usuario al montar si ya hay token
  useEffect(() => {
    if (storedPat && !userData) {
      window.api.github.getUser(storedPat).then(setUserData).catch(() => setAuthState('idle'))
    }
  }, [storedPat])

  const handleLogin = async () => {
    setAuthState('logging-in')
    try {
      const token = await window.api.github.login()
      if (token) {
        setGithubPat(token)
        const user = await window.api.github.getUser(token)
        setUserData(user)
        setAuthState('connected')
      } else {
        setAuthState('error')
      }
    } catch (error) {
      console.error('Error durante el login:', error)
      setAuthState('error')
    }
  }

  const handleDisconnect = () => {
    setGithubPat(null)
    setUserData(null)
    setAuthState('idle')
  }

  return (
    <div className="max-w-2xl mx-auto px-8 py-8">
      <h1 className="text-2xl font-bold text-white mb-8">{t('settings.title')}</h1>

      {/* Launcher */}
      <div className="mb-8">
        <SectionTitle>{t('settings.launcher')}</SectionTitle>
        <div className="rounded-xl border border-border bg-surface divide-y divide-border">
          <SettingRow label={t('settings.launcher')} description={t('settings.launcherDetected')}>
            <div className="flex items-center gap-2">
              <span className="text-sm text-white bg-surface-2 border border-border px-3 py-1.5 rounded-lg">
                Launcher Oficial
              </span>
              <Button variant="ghost" size="sm">
                {t('settings.changeLauncher')}
              </Button>
            </div>
          </SettingRow>
          <SettingRow label={t('settings.instancePath')}>
            <span className="text-xs text-muted font-mono bg-surface-2 border border-border px-2 py-1 rounded max-w-[200px] truncate block">
              C:\mcmm-instances\mi-modpack
            </span>
          </SettingRow>
        </div>
      </div>

      {/* Admin / GitHub OAuth */}
      <div className="mb-8">
        <SectionTitle>{t('settings.adminMode')}</SectionTitle>
        <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
          <div>
            <div className="text-sm font-medium text-white">Cuenta de GitHub</div>
            <div className="text-xs text-muted mt-0.5 leading-relaxed">
              Vicula tu cuenta para crear repositorios y publicar actualizaciones del modpack.
            </div>
          </div>

          {authState === 'connected' && userData ? (
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-border animate-scale-up">
              <div className="flex items-center gap-3">
                <img src={userData.avatarUrl} alt={userData.login} className="w-10 h-10 rounded-full border border-border" />
                <div>
                  <div className="text-sm font-bold text-white">@{userData.login}</div>
                  <div className="text-[10px] text-accent font-medium uppercase tracking-wider">Conectado</div>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={handleDisconnect}>Desvincular</Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Button 
                variant="primary" 
                size="lg" 
                className="w-full" 
                onClick={handleLogin}
                disabled={authState === 'logging-in'}
              >
                {authState === 'logging-in' ? (
                  <>
                    <svg className="w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Esperando autorización...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                    </svg>
                    Vincular cuenta de GitHub
                  </>
                )}
              </Button>
              {authState === 'error' && (
                <p className="text-xs text-danger">Fallo al conectar. Por favor, reinténtalo.</p>
              )}
            </div>
          )}
        </div>

        {/* CurseForge API Key */}
        <div className="rounded-xl border border-border bg-surface p-4 mt-4 space-y-4">
          <div>
            <div className="text-sm font-medium text-white">CurseForge API Key</div>
            <div className="text-xs text-muted mt-0.5 leading-relaxed">
              Requerida para buscar mods en CurseForge desde el panel de administrador.
            </div>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={showCfKey ? 'text' : 'password'}
                value={cfKey}
                onChange={e => setCfKey(e.target.value)}
                placeholder="Introducir x-api-key"
                className="w-full px-3 py-2.5 pr-10 rounded-lg bg-surface-2 border border-border text-white placeholder:text-muted/50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowCfKey(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white transition-colors"
              >
                {showCfKey ? (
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
            <Button
              variant="primary"
              size="md"
              onClick={() => setCurseForgeApiKey(cfKey)}
              disabled={!cfKey}
            >
              Guardar
            </Button>
          </div>
        </div>
      </div>

      {/* Diagnóstico */}
      <div className="mb-8">
        <SectionTitle>Diagnóstico</SectionTitle>
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-6">
            <div className="flex-1">
              <div className="text-sm font-medium text-white">Reporte de Errores</div>
              <div className="text-xs text-muted mt-0.5 leading-relaxed">
                Si experimentas problemas, genera un archivo de diagnóstico para enviarlo al equipo de soporte. 
                Contiene logs recientes e información del sistema.
              </div>
            </div>
            <Button 
              variant="secondary" 
              size="sm"
              onClick={async () => {
                const success = await window.api.system.exportDiagnostics()
                if (success) {
                  alert('Reporte exportado correctamente.')
                }
              }}
            >
              Exportar...
            </Button>
          </div>
        </div>
      </div>

      {/* Versión */}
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
