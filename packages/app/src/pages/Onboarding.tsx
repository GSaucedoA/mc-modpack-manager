import { useState, useEffect } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
import { useAdminStore } from '../features/admin/store'
import { useLauncherStore } from '../features/launcher/store'
import Button from '../shared/components/Button'
import type { Modpack } from '@mc-modpack-manager/shared'
import ThirdPartyNotice from '../shared/components/ThirdPartyNotice'
import GitHubDeviceCode from '../shared/components/GitHubDeviceCode'
import { useGitHubDeviceLogin } from '../shared/hooks/useGitHubDeviceLogin'
import FoundModpacksList from '../features/modpack/components/FoundModpacksList'
import { useFoundModpacks, type FoundModpack } from '../features/modpack/hooks/useFoundModpacks'

// ─── Tipos ───────────────────────────────────────────────────────────────────

type Mode = 'join' | 'create' | 'import' | null
type InstanceType = 'isolated' | 'global'

interface OnboardingState {
  mode: Mode
  repoUrl: string
  repoName: string
  /** Pack que el creador ya tiene en GitHub y eligió abrir en lugar de crear uno */
  existingRepo: { owner: string; repo: string } | null
  instancePath: string
  instanceType: InstanceType
  selectedLauncher: string | null
  launcherDataPath: string | null
}

// ─── Indicador de pasos ───────────────────────────────────────────────────────

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            i === current ? 'w-6 bg-accent' : i < current ? 'w-2 bg-accent/40' : 'w-2 bg-surface-3'
          }`}
        />
      ))}
    </div>
  )
}

// ─── Layout base del wizard ───────────────────────────────────────────────────

function WizardShell({
  children,
  step,
  totalSteps,
  onBack,
  showBack = true,
}: {
  children: React.ReactNode
  step: number
  totalSteps: number
  onBack?: () => void
  showBack?: boolean
}) {
  const theme = useModpackStore(s => s.theme)
  const setTheme = useModpackStore(s => s.setTheme)
  const modpacks = useModpackStore(s => s.modpacks)

  const canCancel = modpacks.length > 0

  return (
    <div className="min-h-screen bg-background flex flex-col p-8 relative transition-colors duration-200">
      {/* Header superior: Navegación y Estado */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between mb-16">
        <div className="flex items-center gap-3">
          {showBack && step > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onBack}
              className="flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
              </svg>
              Atrás
            </Button>
          )}
          
          {canCancel && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => useModpackStore.setState({ onboardingComplete: true })}
              className="flex items-center gap-1.5 text-danger border-danger/20 hover:bg-danger/5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
              Volver al Dashboard
            </Button>
          )}
        </div>

        <StepDots current={step} total={totalSteps} />

        <div className="w-32 flex justify-end">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-lg bg-surface border border-border text-default hover:text-accent transition-all shadow-sm"
            title="Cambiar tema"
          >
            {theme === 'dark' ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Contenido principal centrado pero amplio */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-2xl animate-slide-up px-6">
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── Paso 0: Bienvenida ───────────────────────────────────────────────────────

function StepWelcome({ onNext }: { onNext: () => void }) {
  const { t } = useI18n()
  return (
    <div className="text-center space-y-8">
      {/* Logo */}
      <div className="flex justify-center">
        <div className="w-20 h-20 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center">
          <svg className="w-10 h-10 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
          </svg>
        </div>
      </div>
      <div className="space-y-3">
        <h1 className="text-3xl font-bold text-default">{t('onboarding.welcome')}</h1>
        <p className="text-muted text-base leading-relaxed">{t('onboarding.welcomeSubtitle')}</p>
      </div>
      <Button variant="primary" size="lg" onClick={onNext} className="w-full">
        {t('onboarding.getStarted')}
      </Button>
      <ThirdPartyNotice />
    </div>
  )
}

// ─── Paso 1: Unirse o Crear ───────────────────────────────────────────────────

function StepChooseMode({
  onSelect,
}: {
  onSelect: (mode: Mode) => void
}) {
  const { t } = useI18n()
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-default">{t('onboarding.chooseMode')}</h2>
      </div>
      <div className="space-y-3">
        <button
          onClick={() => onSelect('join')}
          className="w-full text-left p-5 rounded-xl border border-border bg-surface hover:border-accent/50 hover:bg-accent/5 transition-all duration-150 group"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-2 border border-border flex items-center justify-center flex-shrink-0 group-hover:border-accent/30 transition-colors">
              <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
            </div>
            <div>
              <div className="font-semibold text-default">{t('onboarding.joinExisting')}</div>
              <div className="text-sm text-muted mt-0.5">{t('onboarding.joinExistingDesc')}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => onSelect('create')}
          className="w-full text-left p-5 rounded-xl border border-border bg-surface hover:border-accent/50 hover:bg-accent/5 transition-all duration-150 group"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-2 border border-border flex items-center justify-center flex-shrink-0 group-hover:border-accent/30 transition-colors">
              <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
            </div>
            <div>
              <div className="font-semibold text-default">{t('onboarding.createNew')}</div>
              <div className="text-sm text-muted mt-0.5">{t('onboarding.createNewDesc')}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => onSelect('import')}
          className="w-full text-left p-5 rounded-xl border border-border bg-surface hover:border-accent/50 hover:bg-accent/5 transition-all duration-150 group"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-2 border border-border flex items-center justify-center flex-shrink-0 group-hover:border-accent/30 transition-colors">
              <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
              </svg>
            </div>
            <div>
              <div className="font-semibold text-default">Importar de carpeta local</div>
              <div className="text-sm text-muted mt-0.5">Migra un modpack que ya tengas en CurseForge o una instalación manual</div>
            </div>
          </div>
        </button>
      </div>
    </div>
  )
}

// ─── Paso 2c: Importar — Carpeta local ────────────────────────────────────────

function StepImportSource({
  onNext,
  onPathChange,
}: {
  onNext: () => void
  onPathChange: (path: string) => void
}) {
  const { setDraftManifest } = useAdminStore()
  const [path, setPath] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Autodetectar .minecraft al entrar
  useEffect(() => {
    window.api.launcher.detect().then(res => {
      const official = res.find(d => d.id === 'official')
      if (official) {
        setPath(official.installPath)
      } else if (res.length > 0) {
        setPath(res[0].installPath)
      }
    })
  }, [])

  const handleScan = async () => {
    if (!path) return
    setIsScanning(true)
    setError(null)

    try {
      const manifest = await window.api.modpack.scanLocalInstance(path)
      setDraftManifest(manifest)
      onPathChange(path)
      onNext()
    } catch {
      setError('No se pudo analizar la carpeta. Asegúrate de que sea una instancia válida de Minecraft.')
    } finally {
      setIsScanning(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-default">Importar Modpack</h2>
        <p className="text-muted text-sm mt-1">Selecciona la carpeta raíz de tu modpack (donde está el archivo minecraftinstance.json o la carpeta mods)</p>
      </div>
      
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-default">Carpeta del Modpack</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={path}
              readOnly
              placeholder="Selecciona una carpeta..."
              className="flex-1 px-3 py-2.5 rounded-lg bg-surface border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none"
            />
            <Button
              variant="secondary"
              size="md"
              onClick={async () => {
                const res = await window.api.system.selectFolder()
                if (res) setPath(res)
              }}
            >
              Buscar...
            </Button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-400/10 border border-red-400/20 text-red-400 text-xs">
            {error}
          </div>
        )}
      </div>

      <Button 
        variant="primary" 
        size="lg" 
        onClick={handleScan} 
        disabled={!path || isScanning} 
        className="w-full"
      >
        {isScanning ? 'Escaneando...' : 'Analizar e Importar'}
      </Button>
    </div>
  )
}

// ─── Paso 2a: Unirse — URL del repo ──────────────────────────────────────────

function StepJoinRepo({
  value,
  onChange,
  onNext,
}: {
  value: string
  onChange: (v: string) => void
  onNext: () => void
}) {
  const { t } = useI18n()
  const isGithubUrl = value.startsWith('https://github.com/') && value.split('/').length >= 5

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-default">{t('onboarding.joinExisting')}</h2>
        <p className="text-muted text-sm mt-1">{t('onboarding.repoUrlHint')}</p>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-default">{t('onboarding.repoUrl')}</label>
        <input
          type="url"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={t('onboarding.repoUrlPlaceholder')}
          className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-white placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
          autoFocus
          onKeyDown={e => e.key === 'Enter' && isGithubUrl && onNext()}
        />
        {value && !isGithubUrl && (
          <p className="text-xs text-warning flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" />
            </svg>
            Ingresa una URL válida de GitHub
          </p>
        )}
      </div>
      <Button variant="primary" size="lg" onClick={onNext} disabled={!isGithubUrl} className="w-full">
        {t('onboarding.next')}
      </Button>
    </div>
  )
}

// ─── Paso 2b: Crear — PAT + nombre de repo ───────────────────────────────────

function StepCreateRepo({
  repoName,
  onRepoNameChange,
  onNext,
  onOpenExisting,
}: {
  repoName: string
  onRepoNameChange: (v: string) => void
  onNext: () => void
  /** Si se pasa, al conectar GitHub se listan los packs que el usuario ya tiene */
  onOpenExisting?: (pack: FoundModpack) => void
}) {
  const { t } = useI18n()
  const githubPat = useModpackStore(s => s.githubPat)
  const setGithubPat = useModpackStore(s => s.setGithubPat)
  
  const [authState, setAuthState] = useState<'idle' | 'logging-in' | 'connected'>(githubPat ? 'connected' : 'idle')
  const githubLogin = useGitHubDeviceLogin()
  const [userData, setUserData] = useState<{ login: string; avatarUrl: string } | null>(null)

  useEffect(() => {
    if (githubPat && !userData) {
      window.api.github.getUser(githubPat).then(setUserData).catch(() => setAuthState('idle'))
    }
  }, [githubPat])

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
    } catch {
      setAuthState('idle')
    }
  }

  const found = useFoundModpacks(authState === 'connected' ? githubPat : null, Boolean(onOpenExisting))
  const hasFoundPacks = found.state === 'done' && found.packs.length > 0
  const nameTaken = found.state === 'done' && found.packs.some(p => p.repo.toLowerCase() === repoName)
  const isValid = authState === 'connected' && repoName.length > 0 && !nameTaken

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-default">{t('onboarding.createNew')}</h2>
        <p className="text-muted text-sm mt-1">{t('onboarding.createRepoDesc')}</p>
      </div>
      <div className="space-y-4">
        {/* Auth Section */}
        <div className="p-4 rounded-xl border border-border bg-surface-2">
          {authState === 'connected' && userData ? (
            <div className="flex items-center gap-3">
              <img src={userData.avatarUrl} className="w-8 h-8 rounded-full border border-border" alt="Avatar" />
              <div className="text-sm font-medium text-default">Conectado como @{userData.login}</div>
            </div>
          ) : githubLogin.deviceCode ? (
            <GitHubDeviceCode code={githubLogin.deviceCode} onCancel={githubLogin.cancel} />
          ) : (
            <>
              <Button variant="secondary" className="w-full" onClick={handleLogin} disabled={authState === 'logging-in'}>
                {authState === 'logging-in' ? (
                  <>
                    <svg className="w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Esperando...
                  </>
                ) : 'Conectar con GitHub'}
              </Button>
              {githubLogin.error && <p className="mt-2 text-xs text-red-400">{githubLogin.error}</p>}
            </>
          )}
        </div>

        {onOpenExisting && <FoundModpacksList result={found} onOpen={onOpenExisting} />}

        <div className="space-y-2">
          <label className="text-sm font-medium text-default">
            {hasFoundPacks ? 'O crea uno nuevo' : t('onboarding.createRepoName')}
          </label>
          <input
            type="text"
            value={repoName}
            onChange={e => onRepoNameChange(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
            placeholder={t('onboarding.createRepoNamePlaceholder')}
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
          />
          {nameTaken && (
            <p className="text-xs text-muted">Ya tienes un modpack con ese nombre. Usa el botón "Usar este" de la lista para abrirlo.</p>
          )}
        </div>
      </div>
      <Button variant="primary" size="lg" onClick={onNext} disabled={!isValid} className="w-full">
        {t('onboarding.next')}
      </Button>
    </div>
  )
}

// ─── Paso 3: Configurar instancia ────────────────────────────────────────────

function StepInstance({
  instancePath,
  instanceType,
  onPathChange,
  onTypeChange,
  onNext,
}: {
  instancePath: string
  instanceType: InstanceType
  onPathChange: (v: string) => void
  onTypeChange: (v: InstanceType) => void
  onNext: () => void
}) {
  const { t } = useI18n()

  // Efecto para autodetectar .minecraft si el tipo es global
  useEffect(() => {
    if (instanceType === 'global') {
      window.api.launcher.detect().then(res => {
        const official = res.find(d => d.id === 'official')
        if (official) {
          onPathChange(official.installPath)
        } else if (res.length > 0) {
          onPathChange(res[0].installPath)
        }
      })
    } else {
      // Si volvemos a aislada, limpiamos para forzar selección
      onPathChange('')
    }
  }, [instanceType])

  const isValid = instancePath.trim().length > 0

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-default">{t('onboarding.configureInstance')}</h2>
      </div>
      <div className="space-y-3">
        {/* Opción aislada */}
        <button
          onClick={() => onTypeChange('isolated')}
          className={`w-full text-left p-4 rounded-xl border transition-all duration-150 ${
            instanceType === 'isolated'
              ? 'border-accent bg-accent/5'
              : 'border-border bg-surface hover:border-accent/40'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${instanceType === 'isolated' ? 'border-accent' : 'border-muted'}`}>
              {instanceType === 'isolated' && <div className="w-2 h-2 rounded-full bg-accent" />}
            </div>
            <div>
              <div className="font-medium text-default text-sm">{t('onboarding.isolated')}</div>
              <div className="text-xs text-muted mt-0.5">{t('onboarding.isolatedDesc')}</div>
            </div>
          </div>
        </button>
        {/* Opción global */}
        <button
          onClick={() => onTypeChange('global')}
          className={`w-full text-left p-4 rounded-xl border transition-all duration-150 ${
            instanceType === 'global'
              ? 'border-accent bg-accent/5'
              : 'border-border bg-surface hover:border-accent/40'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${instanceType === 'global' ? 'border-accent' : 'border-muted'}`}>
              {instanceType === 'global' && <div className="w-2 h-2 rounded-full bg-accent" />}
            </div>
            <div>
              <div className="font-medium text-default text-sm">{t('onboarding.global')}</div>
              <div className="text-xs text-muted mt-0.5">{t('onboarding.globalDesc')}</div>
            </div>
          </div>
        </button>
      </div>

      {/* Path manual - Solo visible si es AISLADA */}
      {instanceType === 'isolated' && (
        <div className="space-y-2 animate-fade-in">
          <label className="text-sm font-medium text-default">{t('onboarding.instancePath')}</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={instancePath}
              onChange={e => onPathChange(e.target.value)}
              placeholder={t('onboarding.instancePathPlaceholder')}
              className="flex-1 px-3 py-2.5 rounded-lg bg-surface border border-border text-default placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
            />
            <Button
              variant="secondary"
              size="md"
              onClick={async () => {
                const path = await window.api.system.selectFolder()
                if (path) onPathChange(path)
              }}
            >
              {t('onboarding.browse')}
            </Button>
          </div>
        </div>
      )}

      {instanceType === 'global' && instancePath && (
        <div className="p-3 rounded-lg bg-surface-2 border border-border text-xs text-muted animate-fade-in">
          Se usará la carpeta predeterminada: <span className="font-mono text-default">{instancePath}</span>
        </div>
      )}

      <Button variant="primary" size="lg" onClick={onNext} disabled={!isValid} className="w-full">
        {t('onboarding.next')}
      </Button>
    </div>
  )
}

// ─── Paso 4: Seleccionar launcher ────────────────────────────────────────────

const SUPPORTED_LAUNCHERS = [
  { id: 'official', name: 'Launcher Oficial de Minecraft' },
]

function StepLauncher({
  selected,
  customPath,
  onSelect,
  onCustomPathChange,
  onNext,
}: {
  selected: string | null
  customPath: string | null
  onSelect: (id: string) => void
  onCustomPathChange: (path: string | null) => void
  onNext: () => void
}) {
  const { t } = useI18n()
  const [detected, setDetected] = useState<Array<{ id: string; installPath: string }>>([])

  useEffect(() => {
    window.api.launcher.detect().then(res => {
      setDetected(res.map(d => ({ id: d.id, installPath: d.installPath })))
    })
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-default">{t('onboarding.selectLauncher')}</h2>
        <p className="text-muted text-sm mt-1">{t('onboarding.selectLauncherDesc')}</p>
      </div>
      <div className="space-y-3">
        {SUPPORTED_LAUNCHERS.map(launcher => {
          const detection = detected.find(d => d.id === launcher.id)
          const isDetected = !!detection

          return (
            <div key={launcher.id} className="space-y-2">
              <button
                onClick={() => onSelect(launcher.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-150 ${
                  selected === launcher.id
                    ? 'border-accent bg-accent/5'
                    : 'border-border bg-surface hover:border-accent/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${selected === launcher.id ? 'border-accent' : 'border-muted'}`}>
                    {selected === launcher.id && <div className="w-2 h-2 rounded-full bg-accent" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-default text-sm">{launcher.name}</span>
                      {isDetected && (
                        <span className="text-xs px-1.5 py-0.5 rounded bg-accent/10 text-accent border border-accent/20">
                          detectado
                        </span>
                      )}
                    </div>
                    {(detection?.installPath || (selected === launcher.id && customPath)) && (
                      <div className="text-xs text-muted mt-0.5 truncate">
                        {selected === launcher.id && customPath ? customPath : detection?.installPath}
                      </div>
                    )}
                  </div>
                </div>
              </button>
              
              {selected === launcher.id && !isDetected && !customPath && (
                <div className="px-4 pb-2">
                  <p className="text-xs text-warning mb-2">No se detectó automáticamente. Selecciona la carpeta .minecraft manualmente.</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      const path = await window.api.system.selectFolder()
                      if (path) onCustomPathChange(path)
                    }}
                  >
                    Seleccionar carpeta...
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <Button variant="primary" size="lg" onClick={onNext} disabled={!selected} className="w-full">
        {t('onboarding.next')}
      </Button>
    </div>
  )
}

// ─── Paso 5: Todo listo ───────────────────────────────────────────────────────

function StepAllSet({ onFinish, isCompleting }: { onFinish: () => void, isCompleting: boolean }) {
  const { t } = useI18n()
  return (
    <div className="text-center space-y-8">
      <div className="flex justify-center">
        <div className="w-20 h-20 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center">
          {isCompleting ? (
            <svg className="w-10 h-10 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="w-10 h-10 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          )}
        </div>
      </div>
      <div className="space-y-3">
        <h2 className="text-3xl font-bold text-default">{t('onboarding.allSet')}</h2>
        <p className="text-muted">{isCompleting ? 'Creando repositorio en GitHub...' : t('onboarding.allSetDesc')}</p>
      </div>
      <Button variant="primary" size="lg" onClick={onFinish} className="w-full" disabled={isCompleting}>
        {isCompleting ? 'Procesando...' : t('onboarding.start')}
      </Button>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Onboarding() {
  const completeOnboarding = useModpackStore(s => s.completeOnboarding)
  const [step, setStep] = useState(0)
  const [isCompleting, setIsCompleting] = useState(false)
  const [state, setState] = useState<OnboardingState>({
    mode: null,
    repoUrl: '',
    repoName: '',
    existingRepo: null,
    instancePath: '',
    instanceType: 'isolated',
    selectedLauncher: null,
    launcherDataPath: null,
  })

  const update = (partial: Partial<OnboardingState>) =>
    setState(prev => ({ ...prev, ...partial }))

  const TOTAL_STEPS = state.mode === 'import' ? 6 : 5

  const goNext = () => setStep(s => s + 1)
  const goBack = () => setStep(s => s - 1)

  const handleFinish = async () => {
    setIsCompleting(true)
    try {
      let finalOwner = 'local'
      let finalRepo = state.repoName || 'mi-modpack'

      // 1. Crear o Conectar repositorio real en GitHub
      if (state.mode === 'create' && state.existingRepo) {
        const res = await window.api.modpack.connectRepo({ owner: state.existingRepo.owner, repoName: state.existingRepo.repo })
        finalOwner = res.owner
        finalRepo = res.repo
      } else if (state.mode === 'create' || state.mode === 'import') {
        const res = await window.api.modpack.createRepo({ repoName: state.repoName })
        finalOwner = res.owner
        finalRepo = res.repo
      } else if (state.mode === 'join') {
        const urlParts = state.repoUrl.replace('https://github.com/', '').split('/')
        const res = await window.api.modpack.connectRepo({ owner: urlParts[0], repoName: urlParts[1] })
        finalOwner = res.owner
        finalRepo = res.repo
      }

      // 2. Construir el objeto Modpack final
      const modpack: Modpack = {
        id: crypto.randomUUID(),
        name: finalRepo,
        repoOwner: finalOwner,
        repoName: finalRepo,
        instancePath: state.instancePath,
        currentPackVersion: state.mode === 'import' ? '0.1.0' : '0.0.0',
        ...(state.selectedLauncher ? { launcherId: state.selectedLauncher } : {}),
        ...(state.launcherDataPath ? { launcherDataPath: state.launcherDataPath } : {}),
      }

      // 3. Crear perfil en el launcher y guardar en store
      if (state.selectedLauncher) {
        const profileId = `mcmm-${modpack.id}`
        try {
          await window.api.launcher.createOrUpdateProfile({
            launcherId: state.selectedLauncher,
            customPath: state.launcherDataPath ?? undefined,
            profile: {
              id: profileId,
              name: modpack.name,
              instancePath: modpack.instancePath,
              gameVersion: '1.20.1',
              loaderVersion: '',
            },
          })
          
          // Actualizar el store de UI para que el botón "Jugar" funcione
          useLauncherStore.getState().selectLauncher(state.selectedLauncher)
          useLauncherStore.getState().setActiveProfile(profileId)
        } catch (error) {
          console.error('Error al crear el perfil del launcher:', error)
        }
      }

      completeOnboarding(modpack)
    } catch (error) {
      alert(`Error al configurar el repositorio: ${error instanceof Error ? error.message : 'Desconocido'}`)
    } finally {
      setIsCompleting(false)
    }
  }

  const stepContent = () => {
    switch (step) {
      case 0:
        return <StepWelcome onNext={goNext} />
      case 1:
        return <StepChooseMode onSelect={mode => { update({ mode }); goNext() }} />
      case 2:
        if (state.mode === 'import') {
          return <StepImportSource onNext={goNext} onPathChange={v => update({ instancePath: v })} />
        }
        return state.mode === 'join' ? (
          <StepJoinRepo value={state.repoUrl} onChange={v => update({ repoUrl: v })} onNext={goNext} />
        ) : (
          <StepCreateRepo
            repoName={state.repoName}
            onRepoNameChange={v => update({ repoName: v, existingRepo: null })}
            onNext={goNext}
            onOpenExisting={pack => {
              update({ repoName: pack.repo, existingRepo: { owner: pack.owner, repo: pack.repo } })
              goNext()
            }}
          />
        )
      case 3:
        if (state.mode === 'import') {
          return (
            <StepCreateRepo
              repoName={state.repoName}
              onRepoNameChange={v => update({ repoName: v })}
              onNext={goNext}
            />
          )
        }
        return (
          <StepInstance
            instancePath={state.instancePath}
            instanceType={state.instanceType}
            onPathChange={v => update({ instancePath: v })}
            onTypeChange={v => update({ instanceType: v })}
            onNext={goNext}
          />
        )
      case 4:
        if (state.mode === 'import') {
          return (
            <StepInstance
              instancePath={state.instancePath}
              instanceType={state.instanceType}
              onPathChange={v => update({ instancePath: v })}
              onTypeChange={v => update({ instanceType: v })}
              onNext={goNext}
            />
          )
        }
        return (
          <StepLauncher
            selected={state.selectedLauncher}
            customPath={state.launcherDataPath}
            onSelect={v => update({ selectedLauncher: v, launcherDataPath: null })}
            onCustomPathChange={v => update({ launcherDataPath: v })}
            onNext={goNext}
          />
        )
      case 5:
        if (state.mode === 'import') {
          return (
            <StepLauncher
              selected={state.selectedLauncher}
              customPath={state.launcherDataPath}
              onSelect={v => update({ selectedLauncher: v, launcherDataPath: null })}
              onCustomPathChange={v => update({ launcherDataPath: v })}
              onNext={goNext}
            />
          )
        }
        return <StepAllSet onFinish={handleFinish} isCompleting={isCompleting} />
      case 6:
        return <StepAllSet onFinish={handleFinish} isCompleting={isCompleting} />
      default:
        return null
    }
  }

  return (
    <WizardShell step={step} totalSteps={TOTAL_STEPS} onBack={goBack} showBack={step > 0 && step < TOTAL_STEPS}>
      {stepContent()}
    </WizardShell>
  )
}
