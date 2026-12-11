import { useState, useEffect } from 'react'
import { useModpackStore } from '../features/modpack/store'
import Button from '../shared/components/Button'
import GameSettingsSection from '../features/game/components/GameSettingsSection'
import AccountsSection from '../features/account/components/AccountsSection'
import ThirdPartyNotice from '../shared/components/ThirdPartyNotice'
import GitHubDeviceCode from '../shared/components/GitHubDeviceCode'
import { useGitHubDeviceLogin } from '../shared/hooks/useGitHubDeviceLogin'

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[10px] font-bold text-muted uppercase tracking-widest mb-3 ml-1">
      {children}
    </h2>
  )
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between p-4 gap-8">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-default truncate">{label}</div>
        {description && <div className="text-xs text-muted mt-0.5 line-clamp-2">{description}</div>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

type AuthState = 'idle' | 'logging-in' | 'connected' | 'error'

export default function Settings() {
  const setGithubPat = useModpackStore(s => s.setGithubPat)
  const storedPat = useModpackStore(s => s.githubPat)
  const setCurseForgeApiKey = useModpackStore(s => s.setCurseForgeApiKey)
  const storedCfKey = useModpackStore(s => s.curseForgeApiKey)
  const theme = useModpackStore(s => s.theme)
  const setTheme = useModpackStore(s => s.setTheme)

  const [cfKey, setCfKey] = useState(storedCfKey ?? '')
  const [showCfKey, setShowCfKey] = useState(false)
  
  const [authState, setAuthState] = useState<AuthState>(storedPat ? 'connected' : 'idle')
  const githubLogin = useGitHubDeviceLogin()
  const [userData, setUserData] = useState<{ login: string; avatarUrl: string } | null>(null)

  useEffect(() => {
    if (storedPat && !userData) {
      window.api.github.getUser(storedPat).then(setUserData).catch(() => setAuthState('idle'))
    }
  }, [storedPat, userData])

  const handleLogin = async () => {
    setAuthState('logging-in')
    const token = await githubLogin.login()
    if (!token) {
      setAuthState('idle')
      return
    }
    try {
      setGithubPat(token)
      const user = await window.api.github.getUser(token)
      setUserData(user)
      setAuthState('connected')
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
    <div className="max-w-3xl mx-auto px-8 py-8 animate-fade-in">
      <h1 className="text-2xl font-bold text-default mb-8">Ajustes de la Aplicación</h1>

      {/* Apariencia */}
      <div className="mb-8">
        <SectionTitle>Apariencia</SectionTitle>
        <div className="rounded-xl border border-border bg-surface divide-y divide-border">
          <SettingRow 
            label="Tema visual" 
            description="Alterna entre el modo claro y oscuro de la interfaz"
          >
            <div className="flex bg-surface-2 p-1 rounded-lg border border-border">
              <button
                onClick={() => setTheme('light')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                  theme === 'light' ? 'bg-surface shadow-sm text-accent' : 'text-muted hover:text-default'
                }`}
              >
                Claro
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                  theme === 'dark' ? 'bg-surface shadow-sm text-accent' : 'text-muted hover:text-default'
                }`}
              >
                Oscuro
              </button>
            </div>
          </SettingRow>
        </div>
      </div>

      <div className="mb-8">
        <SectionTitle>Cuentas de Minecraft</SectionTitle>
        <AccountsSection />
      </div>

      <div className="mb-8">
        <SectionTitle>Juego y rendimiento</SectionTitle>
        <GameSettingsSection />
      </div>

      {/* Cuentas y APIs */}
      <div className="mb-8">
        <SectionTitle>Cuentas y APIs</SectionTitle>
        <div className="space-y-4">
          {/* GitHub OAuth */}
          <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
            <div>
              <div className="text-sm font-bold text-default">GitHub</div>
              <div className="text-xs text-muted mt-0.5">Autoriza la aplicación para gestionar tus repositorios de modpacks.</div>
            </div>

            {authState === 'connected' && userData ? (
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-2 border border-border">
                <div className="flex items-center gap-3">
                  <img src={userData.avatarUrl} alt={userData.login} className="w-10 h-10 rounded-full border border-border shadow-sm" />
                  <div>
                    <div className="text-sm font-black text-default">@{userData.login}</div>
                    <div className="text-[10px] text-accent font-black uppercase tracking-widest">Cuenta Vinculada</div>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={handleDisconnect} className="text-xs">Desconectar</Button>
              </div>
            ) : githubLogin.deviceCode ? (
              <GitHubDeviceCode code={githubLogin.deviceCode} onCancel={githubLogin.cancel} />
            ) : (
              <>
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  onClick={handleLogin}
                  disabled={authState === 'logging-in'}
                >
                  {authState === 'logging-in' ? 'Pidiendo código a GitHub...' : 'Conectar con GitHub'}
                </Button>
                {(githubLogin.error || authState === 'error') && (
                  <p className="text-xs text-red-400">{githubLogin.error ?? 'No se pudo leer tu perfil de GitHub.'}</p>
                )}
              </>
            )}
          </div>

          {/* CurseForge API Key */}
          <div className="rounded-xl border border-border bg-surface p-4 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1">
                <div className="text-sm font-bold text-default">CurseForge API Key</div>
                <div className="text-xs text-muted mt-0.5 leading-relaxed">
                  Necesaria para detectar actualizaciones automáticamente. 
                  Consíguela en <a href="https://console.curseforge.com/" target="_blank" rel="noreferrer" className="text-accent font-bold underline">console.curseforge.com</a>.
                </div>
              </div>
            </div>
            <div className="relative">
              <input
                type={showCfKey ? 'text' : 'password'}
                value={cfKey}
                onChange={(e) => setCfKey(e.target.value)}
                placeholder="Ingresa tu API Key de CurseForge..."
                className="w-full px-3 py-2.5 pr-10 rounded-lg bg-surface-2 border border-border text-default placeholder:text-muted/50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent transition-all"
              />
              <button
                onClick={() => setShowCfKey(!showCfKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-default transition-colors"
              >
                {showCfKey ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                )}
              </button>
            </div>
            <Button 
              variant="secondary" 
              size="sm" 
              className="w-full font-bold"
              onClick={() => {
                setCurseForgeApiKey(cfKey)
                alert('API Key de CurseForge guardada correctamente.')
              }}
            >
              Guardar Configuración
            </Button>
          </div>
        </div>
      </div>

      {/* Diagnóstico */}
      <div className="mb-8">
        <SectionTitle>Sistema y Soporte</SectionTitle>
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-6">
            <div className="flex-1">
              <div className="text-sm font-bold text-default">Reporte de Errores</div>
              <div className="text-xs text-muted mt-0.5 leading-relaxed">
                Genera un archivo ZIP con logs e info del sistema para recibir asistencia técnica.
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={async () => {
                const success = await window.api.system.exportDiagnostics()
                if (success) alert('Reporte exportado correctamente.')
              }}
            >
              Exportar...
            </Button>
          </div>
        </div>
        <ThirdPartyNotice className="mt-4" />
      </div>
    </div>
  )
}
