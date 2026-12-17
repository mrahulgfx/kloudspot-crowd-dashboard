import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { currentLang, setActiveLang, type Lang } from './locale'
import { ar, en, type Messages } from './messages'

const MESSAGES: Record<Lang, Messages> = { en, ar }


export type MessageKey = keyof Messages
type Vars = Record<string, string | number>

interface I18nValue {
  lang: Lang
  setLang: (lang: Lang) => void
  /** Looks up a message and fills `{name}` placeholders. */
  t: (key: MessageKey, vars?: Vars) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(currentLang)

  const setLang = useCallback((next: Lang) => {
    setActiveLang(next)
    setLangState(next)
  }, [])

  const value = useMemo<I18nValue>(() => {
    const dict = MESSAGES[lang]
    return {
      lang,
      setLang,
      t: (key, vars) => {
        const text = dict[key] ?? en[key]
        if (!vars) return text
        const rtl = lang === 'ar'
        // Arabic sentences with inserted English names or numbers are isolated (RLI … PDI, each value FSI … PDI)
        // so they read right-to-left inside the left-to-right layout instead of coming out jumbled.
        const filled = text.replace(/\{(\w+)\}/g, (_, k: string) => {
          const v = String(vars[k] ?? `{${k}}`)
          return rtl ? `\u2068${v}\u2069` : v
        })
        return rtl ? `\u2067${filled}\u2069` : filled
      },
    }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>')
  return ctx
}
