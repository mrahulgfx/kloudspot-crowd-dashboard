import { useEffect, useRef, useState } from 'react'
import { useLive, type LiveAlert } from '../live/LiveContext'
import { useSite } from '../site/SiteContext'
import { formatTime } from '../utils/time'
import { BellIcon } from './Icons'

function AlertRow({ alert, timeZone }: { alert: LiveAlert; timeZone: string }) {
  const verb = alert.action === 'entry' ? 'Entry' : alert.action === 'exit' ? 'Exit' : alert.action
  return (
    <li className={`alert-row sev-${alert.severity}${alert.read ? '' : ' unread'}`}>
      <span className="sev-dot" aria-hidden />
      <div className="alert-body">
        <div className="alert-title">
          {verb}
          {alert.personName ? ` · ${alert.personName}` : ''}
        </div>
        <div className="alert-meta">
          {alert.zoneName}
          {alert.siteName ? ` · ${alert.siteName}` : ''}
        </div>
      </div>
      <div className="alert-side">
        <span className={`sev-badge sev-${alert.severity}`}>{alert.severity}</span>
        <time>{formatTime(alert.at, timeZone)}</time>
      </div>
    </li>
  )
}

export function AlertsMenu() {
  const { alerts, unread, markAllRead, clearAlerts, connection } = useLive()
  const { site } = useSite()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const timeZone = site?.timezone ?? 'UTC'

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = () => {
    if (open) markAllRead()
    setOpen((o) => !o)
  }

  return (
    <div className="alerts-menu" ref={ref}>
      <button
        type="button"
        className="icon-btn"
        aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}
        aria-expanded={open}
        onClick={toggle}
      >
        <BellIcon />
        {unread > 0 && <span className="badge">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div className="alerts-panel" role="dialog" aria-label="Live alerts">
          <div className="alerts-head">
            <strong>Live alerts</strong>
            <span className={`conn conn-${connection}`}>{connection}</span>
            {alerts.length > 0 && (
              <button type="button" className="link-btn" onClick={clearAlerts}>
                Clear
              </button>
            )}
          </div>
          {alerts.length === 0 ? (
            <p className="alerts-empty">
              No alerts yet. Entry and exit events for this site will appear here as they happen.
            </p>
          ) : (
            <ul className="alerts-list">
              {alerts.map((a) => (
                <AlertRow key={a.id} alert={a} timeZone={timeZone} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** Short-lived toasts for high-severity alerts. */
export function AlertToasts() {
  const { alerts } = useLive()
  const { site } = useSite()
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const visible = alerts
    .filter((a) => a.severity === 'high' && !a.read && !dismissed.has(a.id) && now - a.at < 8000)
    .slice(0, 3)

  if (!visible.length) return null
  return (
    <div className="toasts" role="status" aria-live="polite">
      {visible.map((a) => (
        <div key={a.id} className="toast sev-high">
          <div>
            <strong>High-severity {a.action}</strong>
            <div className="alert-meta">
              {a.zoneName} · {formatTime(a.at, site?.timezone ?? 'UTC')}
            </div>
          </div>
          <button
            type="button"
            className="link-btn"
            aria-label="Dismiss"
            onClick={() => setDismissed((s) => new Set(s).add(a.id))}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
