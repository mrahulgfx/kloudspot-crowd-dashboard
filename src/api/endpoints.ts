import { config } from '../config'
import { ApiError, request } from './client'
import { mockApi } from './mock'
import type {
  DemographicsBucket,
  DemographicsResponse,
  DwellResponse,
  EntriesQuery,
  EntriesResponse,
  EntryRecord,
  FootfallResponse,
  OccupancyBucket,
  OccupancyResponse,
  RangeQuery,
  Site,
} from './types'

export function login(email: string, password: string) {
  return request<{ token: string }>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
}

// Responses are checked where they arrive: a missing field becomes a normal error with Retry, not a crashed page.
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const str = (v: unknown): v is string => typeof v === 'string'
const list = <T>(v: unknown, item: (x: T) => boolean) => Array.isArray(v) && v.every((x) => x != null && item(x as T))

function checked<T>(p: Promise<T>, valid: (d: T) => boolean): Promise<T> {
  return p.then((d) => {
    if (d == null || !valid(d)) throw new ApiError(502, 'The server sent incomplete data. Please try again.')
    return d
  })
}

export function getSites(signal?: AbortSignal) {
  return checked(request<Site[]>('/api/sites', { signal }), (d) => list<Site>(d, (x) => str(x.siteId) && str(x.name)))
}

const post = <T>(path: string, body: unknown, signal?: AbortSignal) =>
  request<T>(path, { method: 'POST', body, signal })

export const analytics = config.useMock
  ? {
      footfall: (q: RangeQuery, _s?: AbortSignal) => mockApi.footfall(q),
      dwell: (q: RangeQuery, _s?: AbortSignal) => mockApi.dwell(q),
      occupancy: (q: RangeQuery, _s?: AbortSignal) => mockApi.occupancy(q),
      demographics: (q: RangeQuery, _s?: AbortSignal) => mockApi.demographics(q),
      entries: (q: EntriesQuery, _s?: AbortSignal) => mockApi.entries(q),
    }
  : {
      footfall: (q: RangeQuery, s?: AbortSignal) =>
        checked(post<FootfallResponse>('/api/analytics/footfall', q, s), (d) => num(d.footfall)),
      dwell: (q: RangeQuery, s?: AbortSignal) =>
        checked(post<DwellResponse>('/api/analytics/dwell', q, s), (d) => num(d.avgDwellMinutes) && num(d.dwellRecords)),
      occupancy: (q: RangeQuery, s?: AbortSignal) =>
        checked(post<OccupancyResponse>('/api/analytics/occupancy', q, s), (d) =>
          list<OccupancyBucket>(d.buckets, (b) => num(b.utc) && num(b.avg)),
        ),
      demographics: (q: RangeQuery, s?: AbortSignal) =>
        checked(post<DemographicsResponse>('/api/analytics/demographics', q, s), (d) =>
          list<DemographicsBucket>(d.buckets, (b) => num(b.utc) && num(b.male) && num(b.female)),
        ),
      entries: (q: EntriesQuery, s?: AbortSignal) =>
        checked(post<EntriesResponse>('/api/analytics/entry-exit', q, s), (d) =>
          num(d.totalRecords) && num(d.totalPages) && list<EntryRecord>(d.records, (r) => (str(r.personName) || str(r.personId)) && num(r.entryUtc)),
        ),
    }
