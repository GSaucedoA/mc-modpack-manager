import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { I18nProvider } from './shared/i18n'
import { useModpackStore } from './features/modpack/store'
import Sidebar from './shared/components/Sidebar'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Settings from './pages/Settings'
import ModpackSettings from './pages/ModpackSettings'

function MainLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-[#0d1117]">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}

function AppRoutes() {
  const onboardingComplete = useModpackStore(s => s.onboardingComplete)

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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </I18nProvider>
  )
}
