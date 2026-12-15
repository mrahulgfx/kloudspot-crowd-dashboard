import type { ReactNode } from 'react'
import { useSite } from '../site/SiteContext'
import { dateKeyInZone, formatDateLabel } from '../utils/time'
import { CalendarIcon, ChevronLeft, ChevronRight, TrendDownIcon, TrendUpIcon } from './Icons'

export function PageHeader({ title }: { title: string }) {
  const { site, dateKey, setDateKey, activeDateKey } = useSite()
  const today = dateKeyInZone(Date.now(), site?.timezone ?? 'UTC')
  const label = activeDateKey === today ? 'Today' : formatDateLabel(activeDateKey)
  return (
    <div className="page-header">
      <h1>{title}</h1>
      <label className="date-picker">
        <CalendarIcon width={16} height={16} />
        <span>{label}</span>
        <input
          type="date"
          aria-label="Select day"
          value={dateKey ?? today}
          max={today}
          onChange={(e) => setDateKey(!e.target.value || e.target.value === today ? null : e.target.value)}
        />
      </label>
    </div>
  )
}

export function Card({ title, aside, children, className = '' }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || aside) && (
        <div className="card-head">
          {title && <h3>{title}</h3>}
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

/** "10% More than yesterday" with an arrow, from the design. */
export function Trend({ current, previous, label = 'yesterday' }: { current?: number | null; previous?: number | null; label?: string }) {
  if (current == null || previous == null) return <p className="trend muted">No comparison data</p>
  if (previous === 0) {
    return <p className="trend muted">{current === 0 ? `Same as ${label}` : `No data for ${label}`}</p>
  }
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct === 0) return <p className="trend muted">Same as {label}</p>
  const up = pct > 0
  return (
    <p className={`trend ${up ? 'up' : 'down'}`}>
      {up ? <TrendUpIcon /> : <TrendDownIcon />}
      <span>
        {Math.abs(pct)}% {up ? 'More' : 'Less'} than {label}
      </span>
    </p>
  )
}

export function Skeleton({ height = 20, width = '100%' }: { height?: number; width?: number | string }) {
  return <span className="skeleton" style={{ height, width }} aria-hidden />
}

export function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="inline-error" role="alert">
      <span>{message}</span>
      <button type="button" className="link-btn" onClick={onRetry}>
        Retry
      </button>
    </div>
  )
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null
  const pages: (number | '…')[] = []
  const add = (p: number) => pages.push(p)
  const window = new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages))
  const sorted = [...window].sort((a, b) => a - b)
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) pages.push('…')
    add(p)
  })
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="page-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className="page-gap">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            className={`page-btn${p === page ? ' active' : ''}`}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" className="page-btn" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight />
      </button>
    </nav>
  )
}
