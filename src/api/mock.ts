/**
 * Local development data. Enabled only with VITE_USE_MOCK=true in `npm run dev`
 * (see config.ts), for when the backend simulation is not running.
 */
import type {
  DemographicsResponse,
  DwellResponse,
  EntriesQuery,
  EntriesResponse,
  EntryRecord,
  FootfallResponse,
  OccupancyResponse,
  RangeQuery,
} from './types'

const HOUR = 3_600_000

// Small deterministic PRNG so the same hour always gives the same number.
function noise(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function hourBuckets(q: RangeQuery) {
  const out: number[] = []
  const end = Math.min(q.toUtc, Date.now())
  for (let t = Math.floor(q.fromUtc / HOUR) * HOUR; t <= end; t += HOUR) out.push(t)
  return out
}

function occupancyAt(t: number) {
  const hour = new Date(t).getUTCHours()
  const daily = Math.max(0, Math.sin(((hour - 3) / 24) * Math.PI * 2)) // peaks mid-day
  return Math.round(120 + daily * 110 + noise(t / HOUR) * 25)
}

const delay = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 250))

const FIRST = ['Alice', 'Brian', 'Catherine', 'David', 'Eva', 'Frank', 'Grace', 'Henry', 'Isabella', 'Jack', 'Katherine', 'Liam', 'Maya', 'Noah', 'Olivia', 'Priya', 'Rahul', 'Sara']
const LAST = ['Johnson', 'Smith', 'Lee', 'Brown', 'White', 'Green', 'Taylor', 'Wilson', 'Martinez', 'Thompson', 'Anderson', 'Rao', 'Khan', 'Mehta']

/** Starting point for the mock live feed, so it lines up with the chart. */
export const mockLiveStart = () => occupancyAt(Math.floor(Date.now() / HOUR) * HOUR)

export const mockApi = {
  footfall: (q: RangeQuery): Promise<FootfallResponse> => {
    const total = hourBuckets(q).reduce((s, t) => s + Math.round(occupancyAt(t) * 0.6), 0)
    return delay({ ...q, footfall: total })
  },
  dwell: (q: RangeQuery): Promise<DwellResponse> =>
    delay({ ...q, avgDwellMinutes: Math.round((7 + noise(q.fromUtc / HOUR) * 4) * 100) / 100, dwellRecords: 400 }),
  occupancy: (q: RangeQuery): Promise<OccupancyResponse> =>
    delay({
      ...q,
      timezone: 'UTC',
      buckets: hourBuckets(q).map((utc) => ({ utc, local: new Date(utc).toISOString(), avg: occupancyAt(utc) })),
    }),
  demographics: (q: RangeQuery): Promise<DemographicsResponse> =>
    delay({
      ...q,
      timezone: 'UTC',
      buckets: hourBuckets(q).map((utc) => {
        const occ = occupancyAt(utc)
        const male = Math.round(occ * (0.53 + noise(utc) * 0.05))
        return { utc, local: new Date(utc).toISOString(), male, female: occ - male }
      }),
    }),
  entries: (q: EntriesQuery): Promise<EntriesResponse> => {
    const totalRecords = 57
    const totalPages = Math.ceil(totalRecords / q.pageSize)
    const start = (q.pageNumber - 1) * q.pageSize
    const records: EntryRecord[] = []
    for (let i = start; i < Math.min(start + q.pageSize, totalRecords); i++) {
      const entryUtc = Math.min(q.toUtc, Date.now()) - i * 7 * 60_000 - 30 * 60_000
      const inside = i < 3
      const dwell = inside ? null : 5 + Math.round(noise(i + 1) * 40)
      records.push({
        personId: `P-${1000 + i}`,
        personName: `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
        gender: i % 2 ? 'male' : 'female',
        zoneName: 'Main Zone',
        entryUtc,
        exitUtc: dwell === null ? null : entryUtc + dwell * 60_000,
        dwellMinutes: dwell,
      })
    }
    return delay({ siteId: q.siteId, totalRecords, totalPages, pageNumber: q.pageNumber, pageSize: q.pageSize, records })
  },
}
