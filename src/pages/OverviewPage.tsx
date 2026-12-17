import { ChartLineUpIcon, ChartPieSliceIcon, FootprintsIcon, TimerIcon, UsersIcon, type Icon } from '@phosphor-icons/react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { analytics } from '../api/endpoints'
import type { OccupancyBucket } from '../api/types'
import { Card, InlineError, PageHeader, Skeleton, Trend } from '../components/Common'
import { cx } from '../utils/cx'
import { DemographicsDonut, DemographicsTimeline, GenderLegend, OccupancyChart, OccupancyLegend } from '../components/Charts'
import { useLive } from '../live/LiveContext'
import { useSite } from '../site/SiteContext'
import { DAY_MS, dayRange, formatDwellLong, previousDay } from '../utils/time'
import { useAsync } from '../utils/useAsync'
import { useI18n } from '../i18n/I18nContext'

/** Historical aggregates refresh slowly; live occupancy comes from the socket. */
const REFRESH_MS = 5 * 60_000

function lastValue(buckets: OccupancyBucket[] | undefined) {
  return buckets?.length ? buckets[buckets.length - 1].avg : null
}
function average(buckets: OccupancyBucket[] | undefined) {
  return buckets?.length ? buckets.reduce((s, b) => s + b.avg, 0) / buckets.length : null
}


function StatBlock({ label, icon: StatIcon, tone, live, loading, value, trend }: {
  label: string
  icon: Icon
  tone: string
  live?: boolean
  loading: boolean
  value: ReactNode
  trend: ReactNode
}) {
  const { t } = useI18n()
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 p-5">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-sm font-medium text-slate-600">
          {label}
          {live && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-1.5 py-0.5 text-xs font-bold tracking-wide text-red-600 uppercase ring-1 ring-red-100">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-red-500" />
              </span>
              {t('overview.live')}
            </span>
          )}
        </h3>
        <div className="mt-2 text-[28px] leading-9 font-semibold tracking-tight tabular-nums">{loading ? <Skeleton height={36} width={110} /> : value}</div>
        <div className="mt-2.5">{trend}</div>
      </div>
      <span className={cx('shrink-0 pt-0.5', tone)}>
        <StatIcon size={26} weight="regular" />
      </span>
    </div>
  )
}

const CARD = 'min-w-0 rounded-2xl border border-slate-200/70 bg-white shadow-sm'

export function OverviewPage() {
  const { site, activeDateKey } = useSite()
  const { liveOccupancy, liveUpdatedAt } = useLive()
  const { t } = useI18n()
  const [tick, setTick] = useState(0)

  const siteId = site?.siteId
  const timeZone = site?.timezone ?? 'UTC'
  // Recomputed on refresh ticks so "today" windows extend to now.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const range = useMemo(() => dayRange(activeDateKey, timeZone), [activeDateKey, timeZone, tick])
  const prev = useMemo(() => previousDay(range), [range])
  // Charts always span the whole selected day, so "today" shows the hours still ahead.
  const chartDomain = useMemo(() => ({ from: range.fromUtc, to: range.fromUtc + DAY_MS }), [range.fromUtc])

  useEffect(() => {
    if (!range.isToday) return
    const id = window.setInterval(() => setTick((t) => t + 1), REFRESH_MS)
    return () => window.clearInterval(id)
  }, [range.isToday])

  const enabled = !!siteId
  const q = { siteId: siteId ?? '', fromUtc: range.fromUtc, toUtc: range.toUtc }
  const pq = { siteId: siteId ?? '', ...prev }
  const deps = [siteId, range.fromUtc, range.toUtc]

  const summary = useAsync(
    async (signal) => {
      const [footfall, footfallPrev, dwell, dwellPrev] = await Promise.all([
        analytics.footfall(q, signal),
        analytics.footfall(pq, signal),
        analytics.dwell(q, signal),
        analytics.dwell(pq, signal),
      ])
      return { footfall, footfallPrev, dwell, dwellPrev }
    },
    deps,
    enabled,
  )

  const occupancy = useAsync(
    async (signal) => {
      const [current, previous] = await Promise.all([analytics.occupancy(q, signal), analytics.occupancy(pq, signal)])
      return { current, previous }
    },
    deps,
    enabled,
  )

  const demographics = useAsync((signal) => analytics.demographics(q, signal), deps, enabled)

  const buckets = occupancy.data?.current.buckets
  const prevBuckets = occupancy.data?.previous.buckets

  // Today: the socket value, falling back to the latest hourly bucket. Past days: the daily average.
  const occValue = range.isToday ? (liveOccupancy ?? lastValue(buckets)) : average(buckets)
  const occPrev = range.isToday ? lastValue(prevBuckets) : average(prevBuckets)

  const gender = useMemo(() => {
    const b = demographics.data?.buckets ?? []
    // The API's hourly buckets are averages, so the sums can be fractional; people are whole.
    return { male: Math.round(b.reduce((s, x) => s + x.male, 0)), female: Math.round(b.reduce((s, x) => s + x.female, 0)) }
  }, [demographics.data])

  if (!site) {
    return (
      <>
        <PageHeader title={t('overview.title')} />
        <Skeleton height={120} />
      </>
    )
  }

  const s = summary.data
  const summaryLoading = summary.loading && !s
  const hasDwell = !!s && s.dwell.dwellRecords > 0

  return (
    <>
      <PageHeader title={t('overview.title')} subtitle={t('overview.subtitle', { site: site.name })} />

      <h2 className="-mb-1 text-lg font-semibold tracking-tight">{t('overview.occupancy')}</h2>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className={cx(CARD, 'grid divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:col-span-2')}>
          <StatBlock
            label={range.isToday ? t('overview.liveOccupancy') : t('overview.avgOccupancy')}
            icon={UsersIcon}
            tone="text-brand-600"
            live={range.isToday}
            loading={occupancy.loading && occValue == null}
            value={occValue == null ? '--' : Math.round(occValue).toLocaleString()}
            trend={<Trend current={occValue} previous={occPrev} />}
          />
          <StatBlock
            label={range.isToday ? t('overview.todayFootfall') : t('overview.footfall')}
            icon={FootprintsIcon}
            tone="text-brand-600"
            loading={summaryLoading}
            value={s ? s.footfall.footfall.toLocaleString() : '--'}
            trend={<Trend current={s?.footfall.footfall} previous={s?.footfallPrev.footfall} />}
          />
        </section>
        <section className={CARD}>
          <StatBlock
            label={t('overview.dwell')}
            icon={TimerIcon}
            tone="text-brand-600"
            loading={summaryLoading}
            value={hasDwell ? formatDwellLong(s.dwell.avgDwellMinutes) : '--'}
            trend={
              <Trend
                current={hasDwell ? s.dwell.avgDwellMinutes : null}
                previous={s && s.dwellPrev.dwellRecords > 0 ? s.dwellPrev.avgDwellMinutes : null}
              />
            }
          />
        </section>
      </div>
      {summary.error && <InlineError message={summary.error} onRetry={summary.retry} />}

      <Card title={t('overview.overall')} icon={ChartLineUpIcon} aside={<OccupancyLegend />}>
        {occupancy.error ? (
          <InlineError message={occupancy.error} onRetry={occupancy.retry} />
        ) : occupancy.loading && !buckets ? (
          <Skeleton height={260} />
        ) : (
          <OccupancyChart
            buckets={buckets ?? []}
            timeZone={timeZone}
            domain={chartDomain}
            liveAt={range.isToday ? (liveUpdatedAt ?? range.toUtc) : null}
          />
        )}
      </Card>

      <h2 className="mt-2 -mb-1 text-lg font-semibold tracking-tight">{t('overview.demographics')}</h2>
      <div className="grid gap-4 xl:grid-cols-[minmax(280px,1fr)_2.4fr]">
        <Card title={t('overview.demoChart')} icon={ChartPieSliceIcon}>
          {demographics.error ? (
            <InlineError message={demographics.error} onRetry={demographics.retry} />
          ) : demographics.loading && !demographics.data ? (
            <Skeleton height={220} />
          ) : (
            <DemographicsDonut male={gender.male} female={gender.female} />
          )}
        </Card>
        <Card title={t('overview.demoAnalysis')} icon={ChartLineUpIcon} aside={<GenderLegend />}>
          {demographics.error ? (
            <InlineError message={demographics.error} onRetry={demographics.retry} />
          ) : demographics.loading && !demographics.data ? (
            <Skeleton height={260} />
          ) : (
            <DemographicsTimeline buckets={demographics.data?.buckets ?? []} timeZone={timeZone} domain={chartDomain} />
          )}
        </Card>
      </div>
    </>
  )
}
