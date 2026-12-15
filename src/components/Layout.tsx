import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { config } from '../config'
import { useSite } from '../site/SiteContext'
import { AlertsMenu, AlertToasts } from './AlertsMenu'
import { EntriesIcon, HomeIcon, Logo, LogoutIcon, MenuIcon, PinIcon } from './Icons'

function initials(email: string) {
  const name = email.split('@')[0].replace(/[^a-z0-9]+/gi, ' ').trim()
  const parts = name.split(' ')
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase() || 'U'
}

export function Layout() {
  const { session, logout } = useAuth()
  const { sites, site, selectSite, loading, error, reload } = useSite()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo />
          <button
            type="button"
            className="icon-btn on-dark"
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            onClick={() => setCollapsed((c) => !c)}
          >
            <MenuIcon />
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Main">
          <NavLink to="/" end className="nav-item">
            <HomeIcon />
            <span>Overview</span>
          </NavLink>
          <NavLink to="/entries" className="nav-item">
            <EntriesIcon />
            <span>Crowd Entries</span>
          </NavLink>
        </nav>
        <button type="button" className="nav-item logout" onClick={logout}>
          <LogoutIcon />
          <span>Logout</span>
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <span className="topbar-title">Crowd Solutions</span>
          <span className="divider" aria-hidden />
          <label className="site-select">
            <PinIcon width={16} height={16} />
            <span className="sr-only">Site</span>
            <select
              value={site?.siteId ?? ''}
              onChange={(e) => selectSite(e.target.value)}
              disabled={loading || !sites.length}
            >
              {loading && <option>Loading sites…</option>}
              {sites.map((s) => (
                <option key={s.siteId} value={s.siteId}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {config.useMock && <span className="mock-pill" title="VITE_USE_MOCK=true">Mock data</span>}
          <div className="topbar-right">
            <AlertsMenu />
            <span className="avatar" title={session?.email}>
              {initials(session?.email ?? '')}
            </span>
          </div>
        </header>

        <main className="content">
          {error ? (
            <div className="error-state">
              <p>Couldn't load sites: {error}</p>
              <button type="button" className="btn" onClick={reload}>
                Try again
              </button>
            </div>
          ) : (
            <Suspense fallback={<div className="skeleton" style={{ height: 240 }} />}>
              <Outlet />
            </Suspense>
          )}
        </main>
      </div>
      <AlertToasts />
    </div>
  )
}
