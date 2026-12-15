import { config } from '../config'
import { request } from './client'
import { mockApi } from './mock'
import type {
  DemographicsResponse,
  DwellResponse,
  EntriesQuery,
  EntriesResponse,
  FootfallResponse,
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

export function getSites(signal?: AbortSignal) {
  return request<Site[]>('/api/sites', { signal })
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
      footfall: (q: RangeQuery, s?: AbortSignal) => post<FootfallResponse>('/api/analytics/footfall', q, s),
      dwell: (q: RangeQuery, s?: AbortSignal) => post<DwellResponse>('/api/analytics/dwell', q, s),
      occupancy: (q: RangeQuery, s?: AbortSignal) => post<OccupancyResponse>('/api/analytics/occupancy', q, s),
      demographics: (q: RangeQuery, s?: AbortSignal) => post<DemographicsResponse>('/api/analytics/demographics', q, s),
      entries: (q: EntriesQuery, s?: AbortSignal) => post<EntriesResponse>('/api/analytics/entry-exit', q, s),
    }
