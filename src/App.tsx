import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import { LiveProvider } from './live/LiveContext'
import { LoginPage } from './pages/LoginPage'
import { SiteProvider } from './site/SiteContext'
import { I18nProvider } from './i18n/I18nContext'

// Charts are the heaviest part of the bundle; keep them off the login screen.
const OverviewPage = lazy(() => import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })))
const EntriesPage = lazy(() => import('./pages/EntriesPage').then((m) => ({ default: m.EntriesPage })))

function ProtectedApp() {
  return (
    <SiteProvider>
      <LiveProvider>
        <Layout />
      </LiveProvider>
    </SiteProvider>
  )
}

export default function App() {
  return (
    <I18nProvider>
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<ProtectedApp />}>
                <Route index element={<OverviewPage />} />
                <Route path="entries" element={<EntriesPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
    </I18nProvider>
  )
}
