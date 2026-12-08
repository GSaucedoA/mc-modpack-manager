import { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { I18nProvider } from './shared/i18n'
import { useModpackStore } from './features/modpack/store'
import { useGameEvents } from './features/game/hooks/useGame'
import Sidebar from './shared/components/Sidebar'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Settings from './pages/Settings'
import ModpackSettings from './pages/ModpackSettings'
import ModList from './pages/Admin/ModList'
import ModEditor from './pages/Admin/ModEditor'
import Publish from './pages/Admin/Publish'
import ServerConfig from './pages/Admin/ServerConfig'

function MainLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}

function AppRoutes() {
  const onboardingComplete = useModpackStore(s => s.onboardingComplete)
  const theme = useModpackStore(s => s.theme)
  useGameEvents()

  // Aplicar tema al elemento HTML raíz
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  if (!onboardingComplete) {
    return (
      <Routes>
        <Route path="*" element={<Onboarding />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/modpack-settings" element={<ModpackSettings />} />
        <Route path="/admin/mods" element={<ModList />} />
        <Route path="/admin/mods/add" element={<ModEditor />} />
        <Route path="/admin/publish" element={<Publish />} />
        <Route path="/admin/server" element={<ServerConfig />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppRoutes />
      </HashRouter>
    </I18nProvider>
  )
}
