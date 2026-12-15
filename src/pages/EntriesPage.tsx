import { useMemo, useState } from 'react'
import { analytics } from '../api/endpoints'
import type { EntryRecord } from '../api/types'
import { Card, InlineError, PageHeader, Pagination, Skeleton } from '../components/Common'
import { config } from '../config'
import { useSite } from '../site/SiteContext'
import { dayRange, formatDwellShort, formatTime } from '../utils/time'
import { useAsync } from '../utils/useAsync'

function genderLabel(r: EntryRecord) {
  const g = (r.gender ?? r.sex ?? '').toLowerCase()
  if (g.startsWith('m')) return 'Male'
  if (g.startsWith('f')) return 'Female'
  return '--'
}

function Avatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/)
  const text = ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?'
  // Stable pastel hue per name.
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <span className="row-avatar" style={{ background: `hsl(${h} 35% 88%)`, color: `hsl(${h} 35% 30%)` }} aria-hidden>
      {text}
    </span>
  )
}

export function EntriesPage() {
  const { site, activeDateKey } = useSite()
  const siteId = site?.siteId
  const timeZone = site?.timezone ?? 'UTC'

  // Fix the window when the filters change, so paging stays consistent while "today" moves on.
  const range = useMemo(() => dayRange(activeDateKey, timeZone), [activeDateKey, timeZone])

  // Back to page 1 whenever the site or day changes.
  const filterKey = `${siteId}|${activeDateKey}`
  const [paging, setPaging] = useState({ key: filterKey, page: 1 })
  const page = paging.key === filterKey ? paging.page : 1
  const setPage = (p: number) => setPaging({ key: filterKey, page: p })

  const { data, error, loading, retry } = useAsync(
    (signal) =>
      analytics.entries(
        { siteId: siteId ?? '', fromUtc: range.fromUtc, toUtc: range.toUtc, pageNumber: page, pageSize: config.entriesPageSize },
        signal,
      ),
    [siteId, range.fromUtc, range.toUtc, page],
    !!siteId,
  )

  const rows = data?.records ?? []

  return (
    <>
      <PageHeader title="Crowd Entries" />
      <Card className="table-card">
        {error ? (
          <InlineError message={error} onRetry={retry} />
        ) : (
          <div className="table-wrap" aria-busy={loading}>
            <table className="entries">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Sex</th>
                  <th scope="col">Entry</th>
                  <th scope="col">Exit</th>
                  <th scope="col">Dwell Time</th>
                </tr>
              </thead>
              <tbody>
                {loading && !data
                  ? Array.from({ length: 6 }, (_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 5 }, (_, j) => (
                          <td key={j}>
                            <Skeleton height={14} />
                          </td>
                        ))}
                      </tr>
                    ))
                  : rows.map((r, i) => (
                      <tr key={`${r.personId}-${r.entryUtc}-${i}`}>
                        <td>
                          <span className="person">
                            <Avatar name={r.personName || r.personId} />
                            {r.personName || r.personId}
                          </span>
                        </td>
                        <td>{genderLabel(r)}</td>
                        <td>{formatTime(r.entryUtc, timeZone)}</td>
                        <td>{r.exitUtc ? formatTime(r.exitUtc, timeZone) : '--'}</td>
                        <td>{r.dwellMinutes != null ? formatDwellShort(r.dwellMinutes) : '--'}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
            {!loading && data && rows.length === 0 && (
              <p className="table-empty">No entries recorded for {site?.name ?? 'this site'} on this day.</p>
            )}
          </div>
        )}
      </Card>
      {data && (
        <div className="table-footer">
          <span className="muted">
            {data.totalRecords.toLocaleString()} {data.totalRecords === 1 ? 'record' : 'records'}
          </span>
          <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </>
  )
}
