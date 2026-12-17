import { currentLang, currentLocale } from '../i18n/locale'

export const DAY_MS = 86_400_000

/** Offset (ms) of `timeZone` from UTC at instant `utc`. */
function tzOffset(utc: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utc))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - Math.floor(utc / 1000) * 1000
}

/** "YYYY-MM-DD" of instant `utc` as seen in `timeZone`. */
export function dateKeyInZone(utc: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(utc),
  )
}

/** UTC instant of local midnight for `dateKey` ("YYYY-MM-DD") in `timeZone`. */
export function zonedMidnight(dateKey: string, timeZone: string): number {
  const [y, m, d] = dateKey.split('-').map(Number)
  const guess = Date.UTC(y, m - 1, d)
  const first = guess - tzOffset(guess, timeZone)
  // Re-check once in case midnight falls across a DST change.
  return guess - tzOffset(first, timeZone)
}

export interface DayRange {
  fromUtc: number
  toUtc: number
  isToday: boolean
}

/** The selected day in the site's timezone, clipped to "now" when it is today. */
export function dayRange(dateKey: string, timeZone: string, now = Date.now()): DayRange {
  const fromUtc = zonedMidnight(dateKey, timeZone)
  const endOfDay = fromUtc + DAY_MS - 1
  const isToday = dateKeyInZone(now, timeZone) === dateKey
  return { fromUtc, toUtc: isToday ? now : endOfDay, isToday }
}

/** The same time window one day earlier, for "vs yesterday" comparisons. */
export function previousDay(range: DayRange): { fromUtc: number; toUtc: number } {
  return { fromUtc: range.fromUtc - DAY_MS, toUtc: range.toUtc - DAY_MS }
}

export function formatTime(utc: number, timeZone: string) {
  return new Intl.DateTimeFormat(currentLocale(), { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(utc))
}

export function formatHour(utc: number, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(utc))
}

export function formatDateLabel(dateKey: string) {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Intl.DateTimeFormat(currentLang() === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

/** 8.5 -> "08min 30sec" (dashboard card format from the design). */
export function formatDwellLong(minutes: number) {
  const total = Math.round(minutes * 60)
  const m = Math.floor(total / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  // RLI … PDI keeps the Arabic units in reading order inside the left-to-right layout.
  return currentLang() === 'ar' ? `\u2067${mm} د ${ss} ث\u2069` : `${mm}min ${ss}sec`
}

/** 20 -> "00:20" (hh:mm, table format from the design). */
export function formatDwellShort(minutes: number) {
  const total = Math.round(minutes)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
