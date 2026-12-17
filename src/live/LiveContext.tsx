import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { io } from 'socket.io-client'
import { config } from '../config'
import { mockLiveStart } from '../api/mock'
import { useAuth } from '../auth/AuthContext'
import { useSite } from '../site/SiteContext'

export type Severity = 'high' | 'medium' | 'low'

export interface LiveAlert {
  id: string
  action: 'entry' | 'exit' | string
  zoneName: string
  siteId: string | null
  siteName: string | null
  personName: string | null
  severity: Severity
  at: number
  read: boolean
}

type ConnectionState = 'connecting' | 'connected' | 'disconnected'

interface LiveState {
  connection: ConnectionState
  /** Latest live occupancy for the selected site, or null until an event arrives. */
  liveOccupancy: number | null
  liveUpdatedAt: number | null
  alerts: LiveAlert[]
  unread: number
  markAllRead: () => void
  clearAlerts: () => void
}

const LiveContext = createContext<LiveState | null>(null)
const MAX_ALERTS = 50

type Raw = Record<string, unknown>

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : typeof v === 'number' ? String(v) : null)
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const obj = (v: unknown): Raw | null => (v && typeof v === 'object' ? (v as Raw) : null)

function firstNumber(d: Raw, keys: string[]) {
  for (const k of keys) {
    const n = num(d[k])
    if (n !== null) return n
  }
  return null
}

function siteIdOf(d: Raw) {
  return str(d.siteId) ?? str(obj(d.site)?.siteId) ?? str(d.site)
}

function parseOccupancy(d: Raw) {
  const count = firstNumber(d, ['siteOccupancy', 'occupancy', 'liveOccupancy', 'count', 'current', 'total', 'value'])
  if (count === null) return null
  const zoneKey = str(d.zoneId) ?? str(obj(d.zone)?.zoneId) ?? str(d.floorId) ?? str(d.floor) ?? '__site__'
  // A site-wide figure replaces the per-zone sum.
  const siteWide = num(d.siteOccupancy) !== null || zoneKey === '__site__'
  return { siteId: siteIdOf(d), zoneKey: siteWide ? '__site__' : zoneKey, count }
}

function parseSeverity(v: unknown): Severity {
  const s = (str(v) ?? '').toLowerCase()
  return s === 'high' || s === 'critical' ? 'high' : s === 'medium' || s === 'warning' ? 'medium' : 'low'
}

let seq = 0
function parseAlert(d: Raw): LiveAlert {
  const zone = obj(d.zone)
  const site = obj(d.site)
  const ts = firstNumber(d, ['ts', 'timestamp', 'utc', 'eventUtc', 'time'])
  return {
    id: `${Date.now()}-${seq++}`,
    action: (str(d.action) ?? str(d.type) ?? str(d.eventType) ?? str(d.direction) ?? 'event').toLowerCase(),
    zoneName: str(d.zoneName) ?? str(zone?.name) ?? str(d.zone) ?? str(d.zoneId) ?? 'Unknown zone',
    siteId: siteIdOf(d),
    siteName: str(d.siteName) ?? str(site?.name),
    personName: str(d.personName) ?? str(d.name),
    severity: parseSeverity(d.severity ?? d.level ?? zone?.securityLevel),
    at: ts ?? (str(d.timestamp) ? Date.parse(String(d.timestamp)) : Date.now()),
    read: false,
  }
}

/** A tiny event source with the same shape as the socket, for VITE_USE_MOCK. */
const MOCK_NAMES = ['Ahmad', 'Mathew', 'Rony', 'Priya', 'Sara', 'Liam', 'Maya', 'Noah']

function startMockFeed(siteId: string, zones: string[], onOcc: (d: Raw) => void, onAlert: (d: Raw) => void) {
  let occ = mockLiveStart()
  const id = window.setInterval(() => {
    const entry = Math.random() > 0.45
    occ = Math.max(0, occ + (entry ? 1 : -1) * Math.ceil(Math.random() * 3))
    onOcc({ siteId, siteOccupancy: occ })
    const zoneName = zones[Math.floor(Math.random() * zones.length)] ?? 'Main Zone'
    // Staging zones are named after their security level ("… HIGH Zone"); keep the badge consistent with it.
    const named = /\b(high|medium|low)\b/i.exec(zoneName)?.[1]?.toLowerCase()
    const r = Math.random()
    const sev = named ?? (r > 0.85 ? 'high' : r > 0.55 ? 'medium' : 'low')
    const personName = MOCK_NAMES[Math.floor(Math.random() * MOCK_NAMES.length)]
    onAlert({ siteId, action: entry ? 'entry' : 'exit', personName, zoneName, severity: sev })
  }, 4000)
  return () => window.clearInterval(id)
}

export function LiveProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const { site } = useSite()
  const [connection, setConnection] = useState<ConnectionState>('connecting')
  // Counts are tagged with the site they belong to, so switching sites never shows stale numbers.
  const [live, setLive] = useState<{ siteId: string | null; counts: Record<string, number>; at: number | null }>({
    siteId: null,
    counts: {},
    at: null,
  })
  const [alerts, setAlerts] = useState<LiveAlert[]>([])
  const siteRef = useRef<string | null>(null)

  const siteId = site?.siteId ?? null
  useEffect(() => {
    siteRef.current = siteId
  }, [siteId])

  const handleOccupancy = useCallback((data: unknown) => {
    const d = obj(data)
    const parsed = d && parseOccupancy(d)
    if (!parsed) return
    if (parsed.siteId && siteRef.current && parsed.siteId !== siteRef.current) return
    const current = siteRef.current
    setLive((prev) => {
      const base = prev.siteId === current ? prev.counts : {}
      const counts = parsed.zoneKey === '__site__' ? { __site__: parsed.count } : { ...base, [parsed.zoneKey]: parsed.count }
      return { siteId: current, counts, at: Date.now() }
    })
  }, [])

  const handleAlert = useCallback((data: unknown) => {
    const d = obj(data)
    if (!d) return
    const alert = parseAlert(d)
    if (alert.siteId && siteRef.current && alert.siteId !== siteRef.current) return
    setAlerts((prev) => [alert, ...prev].slice(0, MAX_ALERTS))
  }, [])

  const token = session?.token ?? null
  const zoneNames = useMemo(() => site?.zones.map((z) => z.name) ?? [], [site])

  useEffect(() => {
    if (!token) return
    if (config.useMock) {
      if (!siteId) return
      setConnection('connected')
      return startMockFeed(siteId, zoneNames, handleOccupancy, handleAlert)
    }
    setConnection('connecting')
    const socket = io(config.socketUrl, {
      transports: ['websocket'],
      auth: { token },
      reconnectionDelayMax: 10_000,
    })
    socket.on('connect', () => setConnection('connected'))
    socket.on('disconnect', () => setConnection('disconnected'))
    socket.on('connect_error', () => setConnection('disconnected'))
    socket.on('live_occupancy', handleOccupancy)
    socket.on('alert', handleAlert)
    return () => {
      socket.removeAllListeners()
      socket.disconnect()
    }
  }, [token, siteId, zoneNames, handleOccupancy, handleAlert])

  const isCurrent = live.siteId === siteId
  const liveOccupancy = useMemo(() => {
    const values = isCurrent ? Object.values(live.counts) : []
    return values.length ? values.reduce((a, b) => a + b, 0) : null
  }, [isCurrent, live.counts])
  const liveUpdatedAt = isCurrent ? live.at : null

  const value = useMemo<LiveState>(
    () => ({
      connection,
      liveOccupancy,
      liveUpdatedAt,
      alerts,
      unread: alerts.filter((a) => !a.read).length,
      markAllRead: () => setAlerts((prev) => prev.map((a) => (a.read ? a : { ...a, read: true }))),
      clearAlerts: () => setAlerts([]),
    }),
    [connection, liveOccupancy, liveUpdatedAt, alerts],
  )
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLive() {
  const ctx = useContext(LiveContext)
  if (!ctx) throw new Error('useLive must be used inside LiveProvider')
  return ctx
}
