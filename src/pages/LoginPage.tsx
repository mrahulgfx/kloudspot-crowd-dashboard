import { CircleNotchIcon, EnvelopeSimpleIcon, EyeIcon, EyeSlashIcon, LockSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { cx } from '../utils/cx'
import { Logo } from '../components/Icons'

// Office photo from Unsplash (Unsplash License), served from their CDN.
const BG = "url('https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1920&q=70')"

const inputClass =
  'peer w-full rounded-xl border bg-white py-3 pr-11 pl-11 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15'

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

  const border = error ? 'border-rose-300' : 'border-slate-200'

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-brand-950 bg-cover bg-center px-4 py-10 sm:px-8" style={{ backgroundImage: BG }}>
      <div className="absolute inset-0 bg-gradient-to-r from-brand-950/90 via-brand-950/70 to-brand-950/40" aria-hidden />

      <div className="relative grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1fr_400px]">
        <div className="text-center text-white lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-white/20 backdrop-blur">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden />
            Real-time crowd analytics
          </span>
          <h1 className="mt-4 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            Welcome to the
            <br />
            <span className="text-brand-200">Crowd Management</span> System
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm text-brand-100/80 sm:text-base lg:mx-0">
            Live occupancy, footfall, dwell time and demographics for every site, in one place.
          </p>
        </div>

        <form className="overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30" onSubmit={onSubmit} noValidate>
          <div className="relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800">
            <div className="absolute -top-10 -right-10 size-40 rounded-full bg-white/10" aria-hidden />
            <div className="absolute -bottom-14 -left-8 size-36 rounded-full bg-white/5" aria-hidden />
            <span className="relative">
              <Logo size={34} />
            </span>
          </div>

          <div className="grid gap-5 p-6 sm:p-7">
            <div>
              <h2 className="text-lg font-semibold">Sign in</h2>
              <p className="text-sm text-slate-500">Use your Kloudspot account to continue.</p>
            </div>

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
                Log In <em className="text-rose-500 not-italic">*</em>
              </span>
              <EnvelopeSimpleIcon size={20} weight="duotone" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 peer-focus:text-brand-600" />
            </label>

            <label className="relative block">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                className={cx(inputClass, border)}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                required
              />
              <span className="field-label">
                Password <em className="text-rose-500 not-italic">*</em>
              </span>
              <LockSimpleIcon size={20} weight="duotone" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400 peer-focus:text-brand-600" />
              <button
                type="button"
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeSlashIcon size={18} weight="duotone" /> : <EyeIcon size={18} weight="duotone" />}
              </button>
            </label>

            {error && (
              <p id="login-error" role="alert" className="-mt-1 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                <WarningCircleIcon size={18} weight="duotone" className="shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.99] disabled:cursor-progress disabled:opacity-80"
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
