import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getSites } from '../api/endpoints'
import type { Site } from '../api/types'
import { dateKeyInZone } from '../utils/time'

const SITE_KEY = 'cms.siteId'

interface SiteState {
  sites: Site[]
  site: Site | null
  loading: boolean
  error: string | null
  selectSite: (siteId: string) => void
  /** Selected day, "YYYY-MM-DD" in the site's timezone. null = today. */
  dateKey: string | null
  setDateKey: (key: string | null) => void
  /** The effective day: dateKey, or today in the site's timezone. */
  activeDateKey: string
  reload: () => void
}

const SiteContext = createContext<SiteState | null>(null)

export function SiteProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<Site[]>([])
  const [siteId, setSiteId] = useState<string | null>(() => localStorage.getItem(SITE_KEY))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dateKey, setDateKey] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)
    getSites(ctrl.signal)
      .then((list) => {
        setSites(list)
        setSiteId((cur) => (cur && list.some((s) => s.siteId === cur) ? cur : (list[0]?.siteId ?? null)))
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [attempt])

  const selectSite = useCallback((id: string) => {
    localStorage.setItem(SITE_KEY, id)
    setSiteId(id)
  }, [])

  const site = sites.find((s) => s.siteId === siteId) ?? null
  const timeZone = site?.timezone ?? 'UTC'
  const activeDateKey = dateKey ?? dateKeyInZone(Date.now(), timeZone)

  const value = useMemo<SiteState>(
    () => ({
      sites,
      site,
      loading,
      error,
      selectSite,
      dateKey,
      setDateKey,
      activeDateKey,
      reload: () => setAttempt((n) => n + 1),
    }),
    [sites, site, loading, error, selectSite, dateKey, activeDateKey],
  )
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSite() {
  const ctx = useContext(SiteContext)
  if (!ctx) throw new Error('useSite must be used inside SiteProvider')
  return ctx
}
