import {
  ArrowClockwiseIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  MinusIcon,
  TrendDownIcon,
  TrendUpIcon,
  WarningCircleIcon,
  type Icon,
} from '@phosphor-icons/react'
import { Component, type ReactNode } from 'react'
import { useSite } from '../site/SiteContext'
import { cx } from '../utils/cx'
import { dateKeyInZone, formatDateLabel } from '../utils/time'
import { useI18n } from '../i18n/I18nContext'

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { site, dateKey, setDateKey, activeDateKey } = useSite()
  const { t } = useI18n()
  const today = dateKeyInZone(Date.now(), site?.timezone ?? 'UTC')
  const label = activeDateKey === today ? t('date.today') : formatDateLabel(activeDateKey)
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <label className="relative inline-flex min-w-44 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium shadow-xs transition hover:border-brand-300 focus-within:ring-2 focus-within:ring-brand-500/40">
        <CalendarBlankIcon size={18} weight="regular" className="text-brand-600" />
        <span className="flex-1">{label}</span>
        <CaretDownIcon size={14} className="text-slate-500" />
        <input
          type="date"
          aria-label={t('date.select')}
          className="date-overlay absolute inset-0 cursor-pointer opacity-0"
          value={dateKey ?? today}
          max={today}
          onChange={(e) => setDateKey(!e.target.value || e.target.value === today ? null : e.target.value)}
        />
      </label>
    </div>
  )
}

interface CardProps {
  title?: string
  icon?: Icon
  aside?: ReactNode
  children: ReactNode
  className?: string
}

export function Card({ title, icon: IconCmp, aside, children, className }: CardProps) {
  return (
    <section className={cx('min-w-0 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm', className)}>
      {(title || aside) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && (
            <h3 className="flex items-center gap-2 text-[15px] font-semibold">
              {IconCmp && (
                <IconCmp size={20} weight="regular" className="shrink-0 text-brand-600" />
              )}
              {title}
            </h3>
          )}
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

/** "10% More than yesterday", as a coloured pill. */
export function Trend({ current, previous }: { current?: number | null; previous?: number | null }) {
  const { t } = useI18n()
  const neutral = (text: string) => (
    <p className="inline-flex items-center gap-1.5 text-[13px] text-slate-500">
      <MinusIcon size={14} />
      {text}
    </p>
  )
  if (current == null || previous == null) return neutral(t('trend.noData'))
  if (previous === 0) return neutral(current === 0 ? t('trend.same') : t('trend.noPrev'))
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct === 0) return neutral(t('trend.same'))
  const up = pct > 0
  const TrendIcon = up ? TrendUpIcon : TrendDownIcon
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-600">
      <span
        className={cx(
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold',
          up ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
        )}
      >
        <TrendIcon size={14} weight="bold" />
        {Math.abs(pct)}%
      </span>
      {up ? t('trend.more') : t('trend.less')}
    </p>
  )
}

export function Skeleton({ height = 20, width = '100%' }: { height?: number; width?: number | string }) {
  return <span className="skeleton" style={{ height, width }} aria-hidden />
}

export function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
      <WarningCircleIcon size={20} weight="regular" className="shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-medium text-rose-700 shadow-xs ring-1 ring-rose-200 hover:bg-rose-100"
      >
        <ArrowClockwiseIcon size={14} weight="bold" />
        {t('retry')}
      </button>
    </div>
  )
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  const { t } = useI18n()
  if (totalPages <= 1) return null
  const shown = [...new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages))].sort((a, b) => a - b)
  const items: (number | 'gap')[] = []
  shown.forEach((p, i) => {
    if (i > 0 && p - shown[i - 1] > 1) items.push('gap')
    items.push(p)
  })
  const btn = 'grid size-9 place-items-center rounded-lg text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40'
  return (
    <nav className="flex items-center gap-1" aria-label={t('page.label')}>
      <button type="button" className={cx(btn, 'text-slate-600 hover:bg-slate-100')} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label={t('page.prev')}>
        <CaretLeftIcon size={16} weight="bold" />
      </button>
      {items.map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} className="px-1 text-slate-500">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            className={cx(btn, p === page ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100')}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" className={cx(btn, 'text-slate-600 hover:bg-slate-100')} disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label={t('page.next')}>
        <CaretRightIcon size={16} weight="bold" />
      </button>
    </nav>
  )
}

/** Last line of defence: a page that throws while rendering shows an error with Retry instead of a blank screen. */
export class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <PageCrashed onRetry={() => this.setState({ failed: false })} /> : this.props.children
  }
}

function PageCrashed({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n()
  return <InlineError message={t('page.crashed')} onRetry={onRetry} />
}
