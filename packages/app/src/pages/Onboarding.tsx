import { useState, useEffect } from 'react'
import { useI18n } from '../shared/i18n'
import { useModpackStore } from '../features/modpack/store'
import Button from '../shared/components/Button'
import type { Modpack } from '@mc-modpack-manager/shared'

// ─── Tipos ───────────────────────────────────────────────────────────────────

type Mode = 'join' | 'create' | null
type InstanceType = 'isolated' | 'global'

interface OnboardingState {
  mode: Mode
  repoUrl: string
  githubPat: string
  repoName: string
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
  return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center p-6">
      <div className="w-full max-w-lg animate-slide-up">
        {/* Header del wizard */}
        <div className="flex items-center justify-between mb-8">
          {showBack && step > 0 ? (
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 text-sm text-muted hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
              </svg>
              Atrás
            </button>
          ) : (
            <div />
          )}
          <StepDots current={step} total={totalSteps} />
        </div>
        {children}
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
        <h1 className="text-3xl font-bold text-white">{t('onboarding.welcome')}</h1>
        <p className="text-muted text-base leading-relaxed">{t('onboarding.welcomeSubtitle')}</p>
      </div>
      <Button variant="primary" size="lg" onClick={onNext} className="w-full">
        {t('onboarding.getStarted')}
      </Button>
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
        <h2 className="text-2xl font-bold text-white">{t('onboarding.chooseMode')}</h2>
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
              <div className="font-semibold text-white">{t('onboarding.joinExisting')}</div>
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
              <div className="font-semibold text-white">{t('onboarding.createNew')}</div>
              <div className="text-sm text-muted mt-0.5">{t('onboarding.createNewDesc')}</div>
            </div>
          </div>
        </button>
      </div>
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
        <h2 className="text-2xl font-bold text-white">{t('onboarding.joinExisting')}</h2>
        <p className="text-muted text-sm mt-1">{t('onboarding.repoUrlHint')}</p>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-white">{t('onboarding.repoUrl')}</label>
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
  pat,
  repoName,
  onPatChange,
  onRepoNameChange,
  onNext,
}: {
  pat: string
  repoName: string
  onPatChange: (v: string) => void
  onRepoNameChange: (v: string) => void
  onNext: () => void
}) {
  const { t } = useI18n()
  const isValid = pat.startsWith('ghp_') && repoName.length > 0

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">{t('onboarding.createNew')}</h2>
        <p className="text-muted text-sm mt-1">{t('onboarding.createRepoDesc')}</p>
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-white">{t('onboarding.githubPat')}</label>
          <input
            type="password"
            value={pat}
            onChange={e => onPatChange(e.target.value)}
            placeholder={t('onboarding.githubPatPlaceholder')}
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-white placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all font-mono"
            autoFocus
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-white">{t('onboarding.createRepoName')}</label>
          <input
            type="text"
            value={repoName}
            onChange={e => onRepoNameChange(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
            placeholder={t('onboarding.createRepoNamePlaceholder')}
            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-white placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
          />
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">{t('onboarding.configureInstance')}</h2>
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
              <div className="font-medium text-white text-sm">{t('onboarding.isolated')}</div>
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
              <div className="font-medium text-white text-sm">{t('onboarding.global')}</div>
              <div className="text-xs text-muted mt-0.5">{t('onboarding.globalDesc')}</div>
            </div>
          </div>
        </button>
      </div>
      {/* Path manual */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-white">{t('onboarding.instancePath')}</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={instancePath}
            onChange={e => onPathChange(e.target.value)}
            placeholder={t('onboarding.instancePathPlaceholder')}
            className="flex-1 px-3 py-2.5 rounded-lg bg-surface border border-border text-white placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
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
      <Button variant="primary" size="lg" onClick={onNext} disabled={!instancePath} className="w-full">
        {t('onboarding.next')}
      </Button>
    </div>
  )
}

// ─── Paso 4: Seleccionar launcher ────────────────────────────────────────────

const SUPPORTED_LAUNCHERS = [
  { id: 'official', name: 'Launcher Oficial de Minecraft' },
  { id: 'sklauncher', name: 'SKLauncher' },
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
        <h2 className="text-2xl font-bold text-white">{t('onboarding.selectLauncher')}</h2>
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
                      <span className="font-medium text-white text-sm">{launcher.name}</span>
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

function StepAllSet({ onFinish }: { onFinish: () => void }) {
  const { t } = useI18n()
  return (
    <div className="text-center space-y-8">
      <div className="flex justify-center">
        <div className="w-20 h-20 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center">
          <svg className="w-10 h-10 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
        </div>
      </div>
      <div className="space-y-3">
        <h2 className="text-3xl font-bold text-white">{t('onboarding.allSet')}</h2>
        <p className="text-muted">{t('onboarding.allSetDesc')}</p>
      </div>
      <Button variant="primary" size="lg" onClick={onFinish} className="w-full">
        {t('onboarding.start')}
      </Button>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Onboarding() {
  const completeOnboarding = useModpackStore(s => s.completeOnboarding)
  const [step, setStep] = useState(0)
  const [state, setState] = useState<OnboardingState>({
    mode: null,
    repoUrl: '',
    githubPat: '',
    repoName: '',
    instancePath: '',
    instanceType: 'isolated',
    selectedLauncher: null,
    launcherDataPath: null,
  })

  const update = (partial: Partial<OnboardingState>) =>
    setState(prev => ({ ...prev, ...partial }))

  const TOTAL_STEPS = 5

  const goNext = () => setStep(s => s + 1)
  const goBack = () => setStep(s => s - 1)

  const handleFinish = async () => {
    // Construir un Modpack mínimo con los datos recogidos durante el onboarding
    const repoUrl = state.mode === 'join' ? state.repoUrl : `https://github.com/local/${state.repoName}`
    const urlParts = repoUrl.replace('https://github.com/', '').split('/')
    const modpack: import('@mc-modpack-manager/shared').Modpack = {
      id: crypto.randomUUID(),
      name: urlParts[1] ?? 'Mi Modpack',
      repoOwner: urlParts[0] ?? 'local',
      repoName: urlParts[1] ?? state.repoName,
      instancePath: state.instancePath,
      currentPackVersion: '0.0.0',
      // exactOptionalPropertyTypes: solo asignar si hay valor
      ...(state.selectedLauncher ? { launcherId: state.selectedLauncher } : {}),
      ...(state.launcherDataPath ? { launcherDataPath: state.launcherDataPath } : {}),
    }

    // Crear perfil en el launcher si se seleccionó uno
    if (state.selectedLauncher) {
      try {
        await window.api.launcher.createOrUpdateProfile({
          launcherId: state.selectedLauncher,
          customPath: state.launcherDataPath ?? undefined,
          profile: {
            id: modpack.id,
            name: modpack.name,
            instancePath: modpack.instancePath,
            gameVersion: '1.20.1', // Placeholder hasta que se obtenga el manifiesto
            loaderVersion: '', // Placeholder hasta que se obtenga el manifiesto
          },
        })
      } catch (error) {
        console.error('Error al crear el perfil del launcher:', error)
        // No bloqueamos el onboarding por esto, el usuario puede intentar de nuevo después
      }
    }

    completeOnboarding(modpack)
  }

  const stepContent = () => {
    switch (step) {
      case 0:
        return <StepWelcome onNext={goNext} />
      case 1:
        return <StepChooseMode onSelect={mode => { update({ mode }); goNext() }} />
      case 2:
        return state.mode === 'join' ? (
          <StepJoinRepo value={state.repoUrl} onChange={v => update({ repoUrl: v })} onNext={goNext} />
        ) : (
          <StepCreateRepo
            pat={state.githubPat}
            repoName={state.repoName}
            onPatChange={v => update({ githubPat: v })}
            onRepoNameChange={v => update({ repoName: v })}
            onNext={goNext}
          />
        )
      case 3:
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
        return <StepAllSet onFinish={handleFinish} />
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
