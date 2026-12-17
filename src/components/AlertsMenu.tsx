import { BellIcon, BellRingingIcon, MapPinIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLive, type LiveAlert } from '../live/LiveContext'
import { useSite } from '../site/SiteContext'
import { cx } from '../utils/cx'
import { formatTime } from '../utils/time'
import { useI18n, type MessageKey } from '../i18n/I18nContext'
import { currentLocale } from '../i18n/locale'

/** Solid severity badges, as in the Figma "Notifications" frame. */
const BADGE: Record<string, string> = {
  high: 'bg-red-700 text-white',
  medium: 'bg-amber-500 text-white',
  low: 'bg-emerald-600 text-white',
}

const CONNECTION: Record<string, { dot: string; label: MessageKey }> = {
  connected: { dot: 'bg-emerald-500', label: 'alerts.live' },
  connecting: { dot: 'bg-amber-400 animate-pulse', label: 'alerts.connecting' },
  disconnected: { dot: 'bg-slate-400', label: 'alerts.offline' },
}

/** "March 03 2025" and "10:12" in the site's time zone. */
function alertStamp(at: number, timeZone: string) {
  const d = new Intl.DateTimeFormat(currentLocale(), { timeZone, month: 'long', day: '2-digit', year: 'numeric' }).formatToParts(at)
  const part = (t: string) => d.find((p) => p.type === t)?.value ?? ''
  const time = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).format(at)
  return { date: `${part('month')} ${part('day')} ${part('year')}`, time }
}

/** "Ahmad Entered" / "دخل Ahmad". */
function alertTitle(alert: LiveAlert, t: ReturnType<typeof useI18n>['t']) {
  const name = alert.personName ?? t('alerts.visitor')
  if (alert.action === 'entry') return t('alerts.entered', { name })
  if (alert.action === 'exit') return t('alerts.exited', { name })
  const action = alert.action ? alert.action[0].toUpperCase() + alert.action.slice(1) : ''
  return t('alerts.event', { name, action })
}

const SEVERITY_KEY: Record<string, MessageKey> = { high: 'severity.high', medium: 'severity.medium', low: 'severity.low' }

function AlertCard({ alert, timeZone, highlight }: { alert: LiveAlert; timeZone: string; highlight: boolean }) {
  const { date, time } = alertStamp(alert.at, timeZone)
  const { t } = useI18n()
  return (
    <li
      className={cx(
        'rounded-xl border px-4 py-3 transition',
        highlight ? 'border-brand-400 bg-brand-50 ring-1 ring-brand-400/40' : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm',
      )}
    >
      <p className="text-xs text-slate-500">
        {date}
        <span className="ms-2 font-medium text-slate-700 tabular-nums">{time}</span>
      </p>
      <p className="mt-1 text-[15px] font-semibold">
        {alertTitle(alert, t)}
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1 text-xs text-slate-500">
          <MapPinIcon size={14} weight="regular" className="shrink-0" />
          <span className="truncate">{alert.zoneName}</span>
        </span>
        <span className={cx('shrink-0 rounded px-2 py-0.5 text-xs font-semibold capitalize shadow-xs', BADGE[alert.severity] ?? BADGE.low)}>
          {SEVERITY_KEY[alert.severity] ? t(SEVERITY_KEY[alert.severity]) : alert.severity}
        </span>
      </div>
    </li>
  )
}

export function AlertsMenu() {
  const { alerts, unread, markAllRead, clearAlerts, connection } = useLive()
  const { site } = useSite()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  // Alerts that were unread when the drawer opened stay highlighted while it is open.
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set())
  const closeRef = useRef<HTMLButtonElement>(null)
  const timeZone = site?.timezone ?? 'UTC'

  const openDrawer = () => {
    setFreshIds(new Set(alerts.filter((a) => !a.read).map((a) => a.id)))
    setOpen(true)
    markAllRead()
  }
  const closeDrawer = () => {
    setOpen(false)
    markAllRead()
  }

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  const Bell = unread > 0 ? BellRingingIcon : BellIcon
  const conn = CONNECTION[connection] ?? CONNECTION.disconnected
  // New alerts that arrive while the drawer is open are highlighted too.
  const isFresh = (a: LiveAlert) => freshIds.has(a.id) || !a.read

  return (
    <>
      <button
        type="button"
        className={cx('relative grid size-10 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-brand-700', open && 'bg-slate-100 text-brand-700')}
        aria-label={unread ? t('alerts.openUnread', { n: unread }) : t('alerts.open')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={openDrawer}
      >
        <Bell size={22} weight="regular" className={cx(unread > 0 && 'origin-top animate-[ring_1.2s_ease-in-out_2]')} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -end-0.5 min-w-5 rounded-full bg-red-600 px-1.5 text-center text-xs leading-5 font-bold text-white ring-2 ring-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {/* Rendered into <body>: the header's backdrop blur would otherwise trap these fixed layers. */}
      {createPortal(
        <>
      {/* Backdrop */}
      <div
        className={cx('fixed inset-0 z-40 bg-slate-900/25 transition-opacity duration-300', open ? 'opacity-100' : 'pointer-events-none opacity-0')}
        onClick={closeDrawer}
        aria-hidden
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('alerts.title')}
        aria-hidden={!open}
        inert={!open}
        className={cx(
          'fixed inset-y-0 end-0 z-50 flex w-[88vw] max-w-[360px] flex-col border-s border-slate-200 bg-white shadow-2xl shadow-slate-900/15 transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full rtl:-translate-x-full',
        )}
      >
        <header className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold">{t('alerts.title')}</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            <span className={cx('size-1.5 rounded-full', conn.dot)} aria-hidden />
            {t(conn.label)}
          </span>
          {alerts.length > 0 && (
            <button type="button" className="ms-auto rounded-md px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50" onClick={clearAlerts}>
              {t('alerts.clear')}
            </button>
          )}
          <button
            ref={closeRef}
            type="button"
            className={cx('grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800', alerts.length === 0 && 'ms-auto')}
            aria-label={t('alerts.close')}
            onClick={closeDrawer}
          >
            <XIcon size={18} weight="bold" />
          </button>
        </header>

        {alerts.length === 0 ? (
          <div className="grid flex-1 content-center justify-items-center gap-3 px-8 text-center">
            <BellIcon size={36} weight="regular" className="text-brand-600" />
            <p className="font-medium">{t('alerts.emptyTitle')}</p>
            <p className="text-sm text-slate-500">{t('alerts.emptyBody', { site: site?.name ?? t('site.thisSite') })}</p>
          </div>
        ) : (
          <ul className="grid flex-1 content-start gap-2.5 overflow-y-auto overscroll-contain p-4">
            {alerts.map((a, i) => (
              <AlertCard key={a.id} alert={a} timeZone={timeZone} highlight={open && i === 0 && isFresh(a)} />
            ))}
          </ul>
        )}
      </aside>
        </>,
        document.body,
      )}
    </>
  )
}

/** Short-lived toasts for high-severity alerts. */
export function AlertToasts() {
  const { alerts } = useLive()
  const { site } = useSite()
  const { t } = useI18n()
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
    <div className="fixed inset-x-4 bottom-4 z-30 grid gap-2 sm:start-auto sm:w-80" role="status" aria-live="polite">
      {visible.map((a) => (
        <div key={a.id} className="flex animate-toast-in items-start gap-3 rounded-2xl border border-red-200 bg-white p-3 shadow-xl shadow-red-900/10">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
            <WarningIcon size={20} weight="regular" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {alertTitle(a, t)}
            </p>
            <p className="truncate text-xs text-slate-500">
              {a.zoneName} · {formatTime(a.at, site?.timezone ?? 'UTC')}
            </p>
          </div>
          <button
            type="button"
            className="grid size-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-600"
            aria-label={t('alerts.dismiss')}
            onClick={() => setDismissed((s) => new Set(s).add(a.id))}
          >
            <XIcon size={14} weight="bold" />
          </button>
        </div>
      ))}
    </div>
  )
}
