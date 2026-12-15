import { useEffect, useMemo, useState } from 'react'
import { analytics } from '../api/endpoints'
import type { OccupancyBucket } from '../api/types'
import { Card, InlineError, PageHeader, Skeleton, Trend } from '../components/Common'
import { DemographicsDonut, DemographicsTimeline, GenderLegend, OccupancyChart, OccupancyLegend } from '../components/Charts'
import { useLive } from '../live/LiveContext'
import { useSite } from '../site/SiteContext'
import { dayRange, formatDwellLong, previousDay } from '../utils/time'
import { useAsync } from '../utils/useAsync'

/** Historical aggregates refresh slowly; live occupancy comes from the socket. */
const REFRESH_MS = 5 * 60_000

function lastValue(buckets: OccupancyBucket[] | undefined) {
  return buckets?.length ? buckets[buckets.length - 1].avg : null
}
function average(buckets: OccupancyBucket[] | undefined) {
  return buckets?.length ? buckets.reduce((s, b) => s + b.avg, 0) / buckets.length : null
}

export function OverviewPage() {
  const { site, activeDateKey } = useSite()
  const { liveOccupancy, liveUpdatedAt } = useLive()
  const [tick, setTick] = useState(0)

  const siteId = site?.siteId
  const timeZone = site?.timezone ?? 'UTC'
  // Recomputed on refresh ticks so "today" windows extend to now.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const range = useMemo(() => dayRange(activeDateKey, timeZone), [activeDateKey, timeZone, tick])
  const prev = useMemo(() => previousDay(range), [range])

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

  // Extend today's chart with the live reading so it moves between hourly buckets.
  const chartBuckets = useMemo(() => {
    if (!buckets) return []
    if (!range.isToday || liveOccupancy == null || liveUpdatedAt == null) return buckets
    const last = buckets[buckets.length - 1]
    if (last && liveUpdatedAt <= last.utc) return buckets
    return [...buckets, { utc: liveUpdatedAt, local: '', avg: liveOccupancy }]
  }, [buckets, range.isToday, liveOccupancy, liveUpdatedAt])

  const gender = useMemo(() => {
    const b = demographics.data?.buckets ?? []
    return { male: b.reduce((s, x) => s + x.male, 0), female: b.reduce((s, x) => s + x.female, 0) }
  }, [demographics.data])

  if (!site) {
    return (
      <>
        <PageHeader title="Overview" />
        <Skeleton height={120} />
      </>
    )
  }

  const s = summary.data
  const summaryLoading = summary.loading && !s

  return (
    <>
      <PageHeader title="Overview" />

      <h2 className="section-title">Occupancy</h2>
      <div className="stats">
        <Card className="stats-pair">
          <div className="stat">
            <h3>{range.isToday ? 'Live Occupancy' : 'Average Occupancy'}</h3>
            {occupancy.loading && occValue == null ? (
              <Skeleton height={32} width={90} />
            ) : (
              <p className="stat-value">{occValue == null ? '--' : Math.round(occValue).toLocaleString()}</p>
            )}
            <Trend current={occValue} previous={occPrev} />
          </div>
          <div className="stat">
            <h3>{range.isToday ? "Today's Footfall" : 'Footfall'}</h3>
            {summaryLoading ? (
              <Skeleton height={32} width={90} />
            ) : (
              <p className="stat-value">{s ? s.footfall.footfall.toLocaleString() : '--'}</p>
            )}
            <Trend current={s?.footfall.footfall} previous={s?.footfallPrev.footfall} />
          </div>
        </Card>
        <Card className="stat">
          <h3>Avg Dwell Time</h3>
          {summaryLoading ? (
            <Skeleton height={32} width={140} />
          ) : (
            <p className="stat-value">{s && s.dwell.dwellRecords > 0 ? formatDwellLong(s.dwell.avgDwellMinutes) : '--'}</p>
          )}
          <Trend
            current={s && s.dwell.dwellRecords > 0 ? s.dwell.avgDwellMinutes : null}
            previous={s && s.dwellPrev.dwellRecords > 0 ? s.dwellPrev.avgDwellMinutes : null}
          />
        </Card>
      </div>
      {summary.error && <InlineError message={summary.error} onRetry={summary.retry} />}

      <Card title="Overall Occupancy" aside={<OccupancyLegend />}>
        {occupancy.error ? (
          <InlineError message={occupancy.error} onRetry={occupancy.retry} />
        ) : occupancy.loading && !buckets ? (
          <Skeleton height={260} />
        ) : (
          <OccupancyChart buckets={chartBuckets} timeZone={timeZone} liveAt={range.isToday ? (liveUpdatedAt ?? range.toUtc) : null} />
        )}
      </Card>

      <h2 className="section-title">Demographics</h2>
      <div className="demographics">
        <Card title="Chart of Demographics">
          {demographics.error ? (
            <InlineError message={demographics.error} onRetry={demographics.retry} />
          ) : demographics.loading && !demographics.data ? (
            <Skeleton height={220} />
          ) : (
            <DemographicsDonut male={gender.male} female={gender.female} />
          )}
        </Card>
        <Card title="Demographics Analysis" aside={<GenderLegend />}>
          {demographics.error ? (
            <InlineError message={demographics.error} onRetry={demographics.retry} />
          ) : demographics.loading && !demographics.data ? (
            <Skeleton height={260} />
          ) : (
            <DemographicsTimeline buckets={demographics.data?.buckets ?? []} timeZone={timeZone} />
          )}
        </Card>
      </div>
    </>
  )
}
