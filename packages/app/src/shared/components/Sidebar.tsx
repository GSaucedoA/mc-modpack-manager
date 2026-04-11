import { NavLink, useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useModpackStore } from '../../features/modpack/store'

const HomeIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
  </svg>
)

const SettingsIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
  </svg>
)

const PackageIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
  </svg>
)

const AdminIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
  </svg>
)

const ServerIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 14.25h13.5m-13.5 0a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3h13.5a3 3 0 0 1 3 3v3.75a3 3 0 0 1-3 3m-13.5 0a3 3 0 0 0-3 3v3.75a3 3 0 0 0 3 3h13.5a3 3 0 0 0 3-3v-3.75a3 3 0 0 0-3-3M6.75 6.75h.008v.008H6.75V6.75Zm0 9h.008v.008H6.75v-.008Z" />
  </svg>
)

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 no-select ${
    isActive
      ? 'bg-accent/10 text-accent font-medium'
      : 'text-muted hover:text-white hover:bg-surface-2'
  }`

export default function Sidebar() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { 
    modpacks, 
    activeModpackId, 
    selectModpack, 
    resetOnboarding, 
    githubPat 
  } = useModpackStore()

  const handleAddModpack = () => {
    // Para agregar un modpack, simplemente reseteamos el flag de onboardingComplete
    // pero sin borrar los modpacks existentes.
    // Sin embargo, el store actual usa onboardingComplete: modpacks.length > 0
    // Así que necesitamos una forma de forzar el onboarding.
    useModpackStore.setState({ onboardingComplete: false })
    navigate('/')
  }

  return (
    <aside className="w-52 flex-shrink-0 flex flex-col border-r border-border bg-surface h-full no-select">
      {/* Logo */}
      <div
        className="flex items-center gap-2.5 px-4 py-4 border-b border-border cursor-pointer"
        onClick={() => navigate('/')}
      >
        <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center flex-shrink-0">
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
          </svg>
        </div>
        <span className="font-semibold text-white text-sm leading-tight">MCModPack<br/>Manager</span>
      </div>

      {/* Selector de Modpacks */}
      <div className="px-2 py-4 border-b border-border">
        <div className="px-3 mb-2 text-[10px] font-bold text-muted uppercase tracking-wider flex items-center justify-between">
          <span>Modpacks</span>
          <button 
            onClick={handleAddModpack}
            className="text-accent hover:text-white transition-colors"
            title="Añadir Modpack"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>
        <div className="space-y-0.5">
          {modpacks.map(mp => (
            <button
              key={mp.id}
              onClick={() => {
                selectModpack(mp.id)
                navigate('/')
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 ${
                activeModpackId === mp.id
                  ? 'bg-accent/10 text-accent font-medium border border-accent/20'
                  : 'text-muted hover:text-white hover:bg-surface-2 border border-transparent'
              }`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${activeModpackId === mp.id ? 'bg-accent animate-pulse' : 'bg-muted/30'}`} />
              <span className="truncate">{mp.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        <NavLink to="/" end className={navLinkClass}>
          <HomeIcon />
          {t('nav.home')}
        </NavLink>
        <NavLink to="/modpack-settings" className={navLinkClass}>
          <PackageIcon />
          {t('nav.modpackSettings')}
        </NavLink>
        <NavLink to="/settings" className={navLinkClass}>
          <SettingsIcon />
          {t('nav.settings')}
        </NavLink>
      </nav>

      {/* Admin Section */}
      {githubPat && (
        <div className="px-2 pb-4">
          <div className="px-3 mb-1 text-[10px] font-bold text-muted uppercase tracking-wider">
            Admin
          </div>
          <nav className="space-y-0.5">
            <NavLink to="/admin/mods" className={navLinkClass}>
              <PackageIcon />
              Mods
            </NavLink>
            <NavLink to="/admin/publish" className={navLinkClass}>
              <AdminIcon />
              Publicar
            </NavLink>
            <NavLink to="/admin/server" className={navLinkClass}>
              <ServerIcon />
              Servidor
            </NavLink>
          </nav>
        </div>
      )}

      {/* Reset onboarding (dev) */}
      {import.meta.env.DEV && (
        <div className="px-2 pb-3">
          <button
            onClick={reset}
            className="w-full text-xs text-muted/50 hover:text-muted px-3 py-1.5 rounded transition-colors"
          >
            ↺ Reset onboarding
          </button>
        </div>
      )}
    </aside>
  )
}
