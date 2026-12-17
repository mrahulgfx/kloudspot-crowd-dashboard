import { GenderFemaleIcon, GenderMaleIcon, SignInIcon, SignOutIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { analytics } from '../api/endpoints'
import type { EntryRecord } from '../api/types'
import { InlineError, PageHeader, Pagination, Skeleton } from '../components/Common'
import { config } from '../config'
import { useSite } from '../site/SiteContext'
import { dayRange, formatDwellShort, formatTime } from '../utils/time'
import { useAsync } from '../utils/useAsync'
import { useI18n } from '../i18n/I18nContext'

function genderOf(r: EntryRecord): 'Male' | 'Female' | null {
  const g = (r.gender ?? r.sex ?? '').toLowerCase()
  if (g.startsWith('m')) return 'Male'
  if (g.startsWith('f')) return 'Female'
  return null
}

function GenderBadge({ gender }: { gender: 'Male' | 'Female' | null }) {
  const { t } = useI18n()
  if (!gender) return <span className="text-slate-500">--</span>
  const male = gender === 'Male'
  const G = male ? GenderMaleIcon : GenderFemaleIcon
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${male ? 'bg-sky-50 text-sky-700 ring-sky-200' : 'bg-pink-50 text-pink-700 ring-pink-200'}`}>
      <G size={13} weight="bold" />
      {male ? t('chart.male') : t('chart.female')}
    </span>
  )
}

function Avatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/)
  const text = ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?'
  // Stable pastel hue per name.
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <span
      className="grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ring-2 ring-white"
      style={{ background: `hsl(${h} 45% 90%)`, color: `hsl(${h} 40% 30%)` }}
      aria-hidden
    >
      {text}
    </span>
  )
}

const TH = 'px-5 py-3 text-start text-xs font-semibold tracking-wide text-slate-500 uppercase'
const TD = 'px-5 py-3.5 whitespace-nowrap'

export function EntriesPage() {
  const { site, activeDateKey } = useSite()
  const { t } = useI18n()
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
      <PageHeader title={t('entries.title')} subtitle={t('entries.subtitle', { site: site?.name ?? t('site.thisSite') })} />
      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
        {error ? (
          <div className="p-5">
            <InlineError message={error} onRetry={retry} />
          </div>
        ) : (
          <div className="overflow-x-auto" aria-busy={loading}>
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80">
                <tr>
                  <th scope="col" className={TH}>{t('entries.name')}</th>
                  <th scope="col" className={TH}>{t('entries.sex')}</th>
                  <th scope="col" className={TH}>{t('entries.entry')}</th>
                  <th scope="col" className={TH}>{t('entries.exit')}</th>
                  <th scope="col" className={TH}>{t('entries.dwell')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && !data
                  ? Array.from({ length: 6 }, (_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 5 }, (_, j) => (
                          <td key={j} className={TD}>
                            <Skeleton height={14} />
                          </td>
                        ))}
                      </tr>
                    ))
                  : rows.map((r, i) => (
                      <tr key={`${r.personId}-${r.entryUtc}-${i}`} className="transition hover:bg-brand-50/40">
                        <td className={TD}>
                          <span className="flex items-center gap-3 font-medium">
                            <Avatar name={r.personName || r.personId} />
                            {r.personName || r.personId}
                          </span>
                        </td>
                        <td className={TD}>
                          <GenderBadge gender={genderOf(r)} />
                        </td>
                        <td className={TD}>
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <SignInIcon size={16} weight="regular" className="text-emerald-600 rtl:-scale-x-100" />
                            {formatTime(r.entryUtc, timeZone)}
                          </span>
                        </td>
                        <td className={TD}>
                          {r.exitUtc ? (
                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                              <SignOutIcon size={16} weight="regular" className="text-slate-500 rtl:-scale-x-100" />
                              {formatTime(r.exitUtc, timeZone)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                              {t('entries.inside')}
                            </span>
                          )}
                        </td>
                        <td className={`${TD} tabular-nums`}>{r.dwellMinutes != null ? formatDwellShort(r.dwellMinutes) : <span className="text-slate-500">--</span>}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
            {!loading && data && rows.length === 0 && (
              <div className="grid justify-items-center gap-2 px-6 py-14 text-center">
                <UsersThreeIcon size={32} weight="regular" className="text-brand-600" />
                <p className="text-sm font-medium">{t('entries.emptyTitle')}</p>
                <p className="text-xs text-slate-500">{t('entries.emptyBody', { site: site?.name ?? t('site.thisSite') })}</p>
              </div>
            )}
          </div>
        )}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <span className="text-sm text-slate-500">
              <strong className="font-semibold text-ink">{data.totalRecords.toLocaleString()}</strong> {data.totalRecords === 1 ? t('entries.record') : t('entries.records')}
            </span>
            <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
          </div>
        )}
      </section>
    </>
  )
}
