import { CaretDownIcon, HouseIcon, ListIcon, MapPinIcon, PowerIcon, UsersThreeIcon, XIcon, type Icon } from '@phosphor-icons/react'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LOGGED_OUT_KEY } from '../auth/AuthContext'
import { useAuth } from '../auth/AuthContext'
import { config } from '../config'
import { useSite } from '../site/SiteContext'
import { AlertsMenu, AlertToasts } from './AlertsMenu'
import { cx } from '../utils/cx'
import { PageErrorBoundary } from './Common'
import { Logo } from './Icons'
import { LanguageToggle } from './LanguageToggle'
import { LogoutDialog } from './LogoutDialog'
import { useI18n, type MessageKey } from '../i18n/I18nContext'

function initials(email: string) {
  const name = email.split('@')[0].replace(/[^a-z0-9]+/gi, ' ').trim()
  const parts = name.split(' ')
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase() || 'U'
}

const NAV: { to: string; label: MessageKey; icon: Icon; end?: boolean }[] = [
  { to: '/', label: 'nav.overview', icon: HouseIcon, end: true },
  { to: '/entries', label: 'nav.entries', icon: UsersThreeIcon },
]

function navClass(collapsed: boolean) {
  return ({ isActive }: { isActive: boolean }) =>
    cx(
      'group relative flex items-center gap-3 overflow-hidden rounded-md px-3 py-2.5 text-sm font-medium transition',
      collapsed && 'lg:justify-center lg:px-0',
      isActive ? 'bg-white/20 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white',
    )
}

export function Layout() {
  const { session, logout } = useAuth()
  const { sites, site, selectSite, loading, error, reload } = useSite()
  const { t } = useI18n()
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const [confirmLogout, setConfirmLogout] = useState(false)
  const cancelLogout = useCallback(() => setConfirmLogout(false), [])
  const doLogout = useCallback(() => {
    // The login screen reads this once to say "You've been logged out".
    sessionStorage.setItem(LOGGED_OUT_KEY, '1')
    logout()
  }, [logout])

  // Close the mobile drawer after navigating.
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setDrawerOpen(false)
  }

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  return (
    <div className="min-h-dvh lg:flex">
      {/* Backdrop for the mobile drawer */}
      <div
        className={cx('fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm transition-opacity lg:hidden', drawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0')}
        onClick={() => setDrawerOpen(false)}
        aria-hidden
      />

      {/* Desktop: this column stretches with the page, so the sidebar colour runs all the way down on long pages. */}
      <div className="contents lg:block lg:shrink-0 lg:bg-[#0e3633]">
      <aside
        className={cx(
          'sidebar-texture fixed inset-y-0 start-0 z-40 flex w-64 flex-col px-3 py-4 text-white shadow-xl shadow-black/10 transition-[transform,width] duration-200',
          'lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
          drawerOpen ? 'translate-x-0' : 'max-lg:-translate-x-full',
          collapsed ? 'lg:w-[76px]' : 'lg:w-64',
        )}
        aria-label={t('nav.sidebar')}
      >
        <div className={cx('mb-6 flex items-center justify-between px-2', collapsed && 'lg:justify-center lg:px-0')}>
          <span className={cx(collapsed && 'lg:hidden')}>
            <Logo size={36} />
          </span>
          <button
            type="button"
            className="hidden size-9 place-items-center rounded-lg text-brand-100 hover:bg-white/10 hover:text-white lg:grid"
            aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
            onClick={() => setCollapsed((c) => !c)}
          >
            <ListIcon size={20} weight="regular" />
          </button>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg text-brand-100 hover:bg-white/10 lg:hidden"
            aria-label={t('nav.closeMenu')}
            onClick={() => setDrawerOpen(false)}
          >
            <XIcon size={20} weight="bold" />
          </button>
        </div>

        <nav className="grid gap-1" aria-label={t('nav.main')}>
          {NAV.map(({ to, label, icon: NavIcon, end }) => (
            <NavLink key={to} to={to} end={end} className={navClass(collapsed)} title={collapsed ? t(label) : undefined}>
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-y-0 start-0 w-[3px] bg-white" aria-hidden />}
                  <NavIcon size={22} weight={isActive ? 'bold' : 'regular'} className="shrink-0" />
                  <span className={cx(collapsed && 'lg:hidden')}>{t(label)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-3">
          <LanguageToggle onDark className="mb-3 w-fit sm:hidden" />
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            title={collapsed ? t('nav.logout') : undefined}
            className={cx(
              'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white',
              collapsed && 'lg:justify-center lg:px-0',
            )}
          >
            <PowerIcon size={22} weight="regular" className="shrink-0" />
            <span className={cx(collapsed && 'lg:hidden')}>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label={t('nav.openMenu')}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <ListIcon size={22} weight="bold" />
          </button>
          <span className="hidden text-base font-semibold sm:inline">{t('appName')}</span>
          <span className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden />

          <label className="relative flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 ps-3 pe-8 text-sm shadow-xs transition hover:border-brand-300 focus-within:ring-2 focus-within:ring-brand-500/40">
            <MapPinIcon size={18} weight="regular" className="shrink-0 text-brand-600" />
            <span className="sr-only">{t('site.label')}</span>
            <select
              className="min-w-0 max-w-44 appearance-none truncate bg-transparent py-0.5 font-medium outline-none sm:max-w-60"
              value={site?.siteId ?? ''}
              onChange={(e) => selectSite(e.target.value)}
              disabled={loading || !sites.length}
            >
              {loading && <option>{t('site.loading')}</option>}
              {sites.map((s) => (
                <option key={s.siteId} value={s.siteId}>
                  {s.name}
                </option>
              ))}
            </select>
            <CaretDownIcon size={14} className="pointer-events-none absolute end-3 text-slate-500" />
          </label>

          {config.useMock && (
            <span className="hidden rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 md:inline" title="VITE_USE_MOCK=true">
              {t('mockData')}
            </span>
          )}

          <div className="ms-auto flex items-center gap-2 sm:gap-3">
            <LanguageToggle className="hidden sm:flex" />
            <AlertsMenu />
            <span
              className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-semibold text-white ring-2 ring-white shadow-sm"
              title={session?.email}
            >
              {initials(session?.email ?? '')}
            </span>
          </div>
        </header>

        <main className="mx-auto grid w-full max-w-[1400px] content-start gap-5 p-4 sm:p-6">
          {error ? (
            <div className="grid justify-items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800">
              <p>{t('site.loadError', { error })}</p>
              <button type="button" className="rounded-lg bg-white px-4 py-2 font-medium ring-1 ring-rose-200 hover:bg-rose-100" onClick={reload}>
                {t('tryAgain')}
              </button>
            </div>
          ) : (
            <PageErrorBoundary key={location.pathname}>
              <Suspense fallback={<div className="skeleton" style={{ height: 240 }} />}>
                <Outlet />
              </Suspense>
            </PageErrorBoundary>
          )}
        </main>
      </div>
      <AlertToasts />
      <LogoutDialog open={confirmLogout} email={session?.email} onCancel={cancelLogout} onConfirm={doLogout} />
    </div>
  )
}
