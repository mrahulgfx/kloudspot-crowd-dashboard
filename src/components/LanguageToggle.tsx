import { cx } from '../utils/cx'

const LANGS = [
  { code: 'en', label: 'En', title: 'English' },
  { code: 'ar', label: 'ع', title: 'العربية (coming soon)' },
] as const

/** The En | ع switch from the design. Arabic is a placeholder until translations exist. */
export function LanguageToggle() {
  const lang: string = 'en'
  return (
    <div className="hidden items-center gap-0.5 rounded-full border border-slate-200 bg-white p-0.5 shadow-xs sm:flex" role="group" aria-label="Language">
      {LANGS.map((l) => {
        const active = l.code === lang
        return (
          <button
            key={l.code}
            type="button"
            title={l.title}
            aria-pressed={active}
            disabled={!active && l.code === 'ar'}
            className={cx(
              'grid size-7 place-items-center rounded-full text-xs font-semibold transition',
              active ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:text-brand-700 disabled:cursor-not-allowed',
            )}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}
