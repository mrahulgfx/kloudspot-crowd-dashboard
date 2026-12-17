import { useI18n } from '../i18n/I18nContext'
import type { Lang } from '../i18n/locale'
import { cx } from '../utils/cx'

const LANGS: { code: Lang; label: string; title: string }[] = [
  { code: 'en', label: 'En', title: 'English' },
  { code: 'ar', label: 'ع', title: 'العربية' },
]

/** The En | ع switch from the design: swaps the interface text, the layout stays put. */
export function LanguageToggle({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const { lang, setLang, t } = useI18n()
  return (
    <div
      className={cx(
        'flex items-center gap-0.5 rounded-full border p-0.5 shadow-xs',
        onDark ? 'border-white/25 bg-white/10 backdrop-blur' : 'border-slate-200 bg-white',
        className,
      )}
      role="group"
      aria-label={t('lang.group')}
    >
      {LANGS.map((l) => {
        const active = l.code === lang
        return (
          <button
            key={l.code}
            type="button"
            title={l.title}
            lang={l.code}
            aria-pressed={active}
            onClick={() => setLang(l.code)}
            className={cx(
              'grid size-7 place-items-center rounded-full text-xs font-semibold transition',
              active ? 'bg-brand-600 text-white shadow-sm' : onDark ? 'text-white/80 hover:text-white' : 'text-slate-500 hover:text-brand-700',
            )}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}
