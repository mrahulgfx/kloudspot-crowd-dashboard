import { CheckCircleIcon, CircleNotchIcon, EyeIcon, EyeSlashIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { LOGGED_OUT_KEY, useAuth } from '../auth/AuthContext'
import { cx } from '../utils/cx'
import { Logo } from '../components/Icons'

// Office photo from Unsplash (Unsplash License), served from their CDN.
const BG = "url('https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1920&q=70')"

const inputClass =
  'w-full rounded-lg border bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15'

export function LoginPage() {
  const { session, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'
  // Set by the logout dialog; read once, then cleared.
  const [justLoggedOut] = useState(() => sessionStorage.getItem(LOGGED_OUT_KEY) === '1')
  useEffect(() => sessionStorage.removeItem(LOGGED_OUT_KEY), [])
  const loggedOut = justLoggedOut && !error
  if (session) return <Navigate to={from} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your login ID and password.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? 'Invalid login ID or password.'
          : (err as Error).message || 'Login failed. Please try again.',
      )
      setSubmitting(false)
    }
  }

  const border = error ? 'border-red-400' : 'border-slate-300'

  return (
    <div className="relative grid min-h-dvh overflow-hidden bg-slate-900">
      {/* Greyscale office photo with a neutral scrim, as in the Figma login frame. */}
      <div className="absolute inset-0 scale-105 bg-cover bg-center grayscale" style={{ backgroundImage: BG }} aria-hidden />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/60 to-slate-900/45" aria-hidden />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-10 sm:px-10 lg:grid-cols-[1fr_380px]">
        <h1 className="text-center text-3xl leading-tight font-semibold tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-left lg:text-[40px]">
          Welcome to the
          <br />
          Crowd Management System
        </h1>

        <form className="overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/40 ring-1 ring-white/10" onSubmit={onSubmit} noValidate>
          <div className="relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-900">
            {/* Faint diagonal lines, echoing the sidebar texture. */}
            <svg className="absolute inset-0 size-full opacity-[0.12]" aria-hidden>
              <defs>
                <pattern id="login-lines" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
                  <line x1="0" y1="0" x2="0" y2="46" stroke="#fff" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#login-lines)" />
            </svg>
            <span className="relative">
              <Logo size={34} />
            </span>
          </div>

          <div className="grid gap-5 px-6 pt-7 pb-6">
            {loggedOut && (
              <p role="status" className="-mt-1 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800 ring-1 ring-brand-200">
                <CheckCircleIcon size={18} weight="duotone" className="shrink-0 text-brand-600" />
                You've been logged out.
              </p>
            )}

            <label className="relative block">
              <input
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="name@company.com"
                className={cx(inputClass, border)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                required
                autoFocus
              />
              <span className="field-label">
                Log In <em className="text-red-500 not-italic">*</em>
              </span>
            </label>

            <label className="relative block">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••••"
                className={cx(inputClass, border, 'pr-12')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                required
              />
              <span className="field-label">
                Password <em className="text-red-500 not-italic">*</em>
              </span>
              <button
                type="button"
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeSlashIcon size={20} /> : <EyeIcon size={20} />}
              </button>
            </label>

            {error && (
              <p id="login-error" role="alert" className="-mt-1 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                <WarningCircleIcon size={18} weight="duotone" className="shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 py-3 text-sm font-semibold text-white shadow-md shadow-brand-600/30 transition hover:bg-brand-700 hover:shadow-lg active:scale-[0.99] disabled:cursor-progress disabled:opacity-80"
            >
              {submitting && <CircleNotchIcon size={18} weight="bold" className="animate-spin" />}
              {submitting ? 'Logging in…' : 'Login'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
