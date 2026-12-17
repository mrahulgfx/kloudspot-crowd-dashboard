import { BellIcon, BellRingingIcon, SignInIcon, SignOutIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { useLive, type LiveAlert } from '../live/LiveContext'
import { useSite } from '../site/SiteContext'
import { formatTime } from '../utils/time'
import { cx } from '../utils/cx'

const SEVERITY: Record<string, { chip: string; icon: string; bar: string }> = {
  high: { chip: 'bg-rose-50 text-rose-700 ring-rose-200', icon: 'bg-rose-50 text-rose-600', bar: 'bg-rose-500' },
  medium: { chip: 'bg-amber-50 text-amber-700 ring-amber-200', icon: 'bg-amber-50 text-amber-600', bar: 'bg-amber-500' },
  low: { chip: 'bg-brand-50 text-brand-700 ring-brand-200', icon: 'bg-brand-50 text-brand-600', bar: 'bg-brand-400' },
}
const sev = (s: string) => SEVERITY[s] ?? SEVERITY.low

const CONNECTION: Record<string, string> = {
  connected: 'bg-emerald-500',
  mock: 'bg-amber-500',
  connecting: 'bg-amber-400 animate-pulse',
  disconnected: 'bg-slate-400',
  error: 'bg-rose-500',
}

function AlertRow({ alert, timeZone }: { alert: LiveAlert; timeZone: string }) {
  const isExit = alert.action === 'exit'
  const verb = alert.action === 'entry' ? 'Entry' : isExit ? 'Exit' : alert.action
  const ActionIcon = isExit ? SignOutIcon : SignInIcon
  const s = sev(alert.severity)
  return (
    <li className={cx('relative flex gap-3 px-4 py-3 transition hover:bg-slate-50', !alert.read && 'bg-brand-50/40')}>
      {!alert.read && <span className={cx('absolute inset-y-3 left-0 w-1 rounded-r-full', s.bar)} aria-hidden />}
      <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', s.icon)}>
        <ActionIcon size={18} weight="duotone" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {verb}
          {alert.personName ? ` · ${alert.personName}` : ''}
        </p>
        <p className="truncate text-xs text-slate-500">
          {alert.zoneName}
          {alert.siteName ? ` · ${alert.siteName}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1', s.chip)}>{alert.severity}</span>
        <time className="text-[11px] text-slate-400">{formatTime(alert.at, timeZone)}</time>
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

  const Bell = unread > 0 ? BellRingingIcon : BellIcon

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className={cx('relative grid size-10 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-brand-700', open && 'bg-slate-100 text-brand-700')}
        aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}
        aria-expanded={open}
        onClick={toggle}
      >
        <Bell size={22} weight="duotone" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-rose-500 px-1.5 text-center text-[11px] leading-5 font-bold text-white ring-2 ring-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          className="fixed inset-x-3 top-[72px] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-96"
          role="dialog"
          aria-label="Live alerts"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
            <strong className="text-sm">Live alerts</strong>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 capitalize">
              <span className={cx('size-1.5 rounded-full', CONNECTION[connection] ?? 'bg-slate-400')} aria-hidden />
              {connection}
            </span>
            {alerts.length > 0 && (
              <button type="button" className="ml-auto text-xs font-medium text-brand-700 hover:underline" onClick={clearAlerts}>
                Clear all
              </button>
            )}
          </div>
          {alerts.length === 0 ? (
            <div className="grid justify-items-center gap-2 px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                <BellIcon size={24} weight="duotone" />
              </span>
              <p className="text-sm font-medium">No alerts yet</p>
              <p className="text-xs text-slate-500">Entry and exit events for this site will appear here as they happen.</p>
            </div>
          ) : (
            <ul className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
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
    <div className="fixed right-4 bottom-4 left-4 z-50 grid gap-2 sm:left-auto sm:w-80" role="status" aria-live="polite">
      {visible.map((a) => (
        <div key={a.id} className="flex animate-toast-in items-start gap-3 rounded-2xl border border-rose-200 bg-white p-3 shadow-xl shadow-rose-900/10">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
            <WarningIcon size={20} weight="duotone" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold capitalize">High-severity {a.action}</p>
            <p className="truncate text-xs text-slate-500">
              {a.zoneName} · {formatTime(a.at, site?.timezone ?? 'UTC')}
            </p>
          </div>
          <button
            type="button"
            className="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Dismiss"
            onClick={() => setDismissed((s) => new Set(s).add(a.id))}
          >
            <XIcon size={14} weight="bold" />
          </button>
        </div>
      ))}
    </div>
  )
}
