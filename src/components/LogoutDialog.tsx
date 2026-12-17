import { CircleNotchIcon, PowerIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { cx } from '../utils/cx'
import { useI18n } from '../i18n/I18nContext'

interface Props {
  open: boolean
  email?: string
  onCancel: () => void
  onConfirm: () => void
}

/** Confirmation before signing out, in the same teal language as the login card. */
export function LogoutDialog({ open, email, onCancel, onConfirm }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [leaving, setLeaving] = useState(false)
  const { t } = useI18n()

  useEffect(() => {
    if (!open) return
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  const confirm = () => {
    setLeaving(true)
    // A short beat so the button state is visible before the screen changes.
    window.setTimeout(onConfirm, 350)
  }

  return (
    <div className={cx('fixed inset-0 z-[60] grid place-items-center p-4 transition', open ? 'visible' : 'invisible')} inert={!open} aria-hidden={!open}>
      <div className={cx('absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-200', open ? 'opacity-100' : 'opacity-0')} onClick={onCancel} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="logout-title"
        aria-describedby="logout-desc"
        className={cx(
          'relative w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-900/25 transition duration-200',
          open ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-95 opacity-0',
        )}
      >
        <div className="relative grid place-items-center overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 py-7">
          <div className="absolute -top-12 -end-10 size-40 rounded-full bg-white/10" aria-hidden />
          <div className="absolute -bottom-16 -start-10 size-40 rounded-full bg-white/5" aria-hidden />
          <span className="relative grid size-16 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/30 backdrop-blur">
            <PowerIcon size={32} weight="regular" />
          </span>
        </div>
        <div className="grid gap-1.5 px-6 pt-5 pb-6 text-center">
          <h2 id="logout-title" className="text-lg font-semibold">
            {t('logout.title')}
          </h2>
          <p id="logout-desc" className="text-sm text-slate-500">
            {email ? (
              <>
                {t('logout.signedInAs')} <span className="font-medium text-slate-700" dir="ltr">{email}</span>. {t('logout.body')}
              </>
            ) : (
              t('logout.body')
            )}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              ref={cancelRef}
              type="button"
              onClick={onCancel}
              disabled={leaving}
              className="rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {t('logout.cancel')}
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={leaving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 disabled:cursor-progress"
            >
              {leaving ? <CircleNotchIcon size={16} weight="bold" className="animate-spin" /> : <PowerIcon size={16} weight="bold" />}
              {leaving ? t('logout.leaving') : t('logout.confirm')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
