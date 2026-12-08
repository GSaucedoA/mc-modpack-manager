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
      : 'text-muted hover:text-default hover:bg-surface-2'
  }`

export default function Sidebar() {
  const navigate = useNavigate()
  const { 
    modpacks, 
    activeModpackId, 
    selectModpack, 
    resetOnboarding
  } = useModpackStore()

  const handleAddModpack = () => {
    useModpackStore.setState({ onboardingComplete: false })
    navigate('/')
  }

  return (
    <aside className="w-56 flex-shrink-0 flex flex-col border-r border-border bg-surface h-full no-select">
      {/* Branding */}
      <div className="px-6 py-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white shadow-lg shadow-accent/20">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
            </svg>
          </div>
          <span className="font-black text-default text-lg leading-tight tracking-tighter">MCModPack<br/>Manager</span>
        </div>
      </div>

      {/* Selector de Modpacks */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-6 mb-2 flex items-center justify-between">
          <span className="text-[10px] font-bold text-muted uppercase tracking-widest">Mis Modpacks</span>
          <button 
            onClick={handleAddModpack}
            className="w-6 h-6 rounded-full bg-accent/10 text-accent flex items-center justify-center hover:bg-accent hover:text-white transition-all shadow-sm"
            title="Añadir Modpack"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>

        <div className="px-3 space-y-1 overflow-y-auto flex-1">
          {modpacks.map(mp => (
            <button
              key={mp.id}
              onClick={() => {
                selectModpack(mp.id)
                navigate('/')
              }}
              className={`w-full text-left p-3 rounded-xl border transition-all duration-200 group ${
                activeModpackId === mp.id 
                  ? 'bg-accent/10 border-accent/20' 
                  : 'border-transparent hover:border-border hover:bg-surface-2'
              }`}
            >
              <div className={`font-bold text-sm truncate transition-colors ${
                activeModpackId === mp.id ? 'text-accent' : 'text-default group-hover:text-accent'
              }`}>
                {mp.name}
              </div>
              <div className="text-[10px] text-muted truncate mt-0.5 uppercase font-mono tracking-tighter">
                {mp.repoOwner}/{mp.repoName}
              </div>
            </button>
          ))}
          {modpacks.length === 0 && (
            <div className="px-3 py-8 text-center border-2 border-dashed border-border rounded-2xl mx-3">
              <div className="text-[10px] text-muted font-medium italic">No hay packs todavía</div>
            </div>
          )}
        </div>
      </div>

      {/* Global Config */}
      <div className="px-3 py-6 border-t border-border space-y-1">
        <NavLink to="/" end className={navLinkClass}>
          <HomeIcon />
          Panel de Inicio
        </NavLink>
        <NavLink to="/settings" className={navLinkClass}>
          <SettingsIcon />
          Ajustes de la App
        </NavLink>
        {import.meta.env.DEV && (
          <button
            onClick={resetOnboarding}
            className="w-full text-[10px] text-muted/40 hover:text-danger text-left px-3 py-2 transition-colors uppercase font-bold tracking-widest"
          >
            ↺ Reset onboarding
          </button>
        )}
      </div>
    </aside>
  )
}
