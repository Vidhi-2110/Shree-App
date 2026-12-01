import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Eye, EyeOff, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const field =
  'w-full rounded-lg bg-slate-100/80 px-4 py-3 text-sm text-slate-800 outline-none ring-1 ring-transparent placeholder:text-slate-400 focus:bg-white focus:ring-indigo-300'

export default function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from || '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreed, setAgreed] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your email and password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-white via-sky-50 to-blue-200">
      {/* Soft background glows and wave */}
      <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-sky-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-[28rem] w-[28rem] rounded-full bg-indigo-300/50 blur-3xl" />
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 w-full"
        viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden="true"
      >
        <defs>
          <linearGradient id="wave" x1="0" x2="1">
            <stop offset="0" stopColor="#bfdbfe" stopOpacity="0.1" />
            <stop offset="0.6" stopColor="#a5b4fc" stopOpacity="0.55" />
            <stop offset="1" stopColor="#818cf8" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path d="M0 260 C 300 120 600 360 900 230 S 1300 120 1440 200 V400 H0 Z" fill="url(#wave)" />
      </svg>

      {/* Brand */}
      <div className="relative flex items-center gap-2 px-8 py-6 text-indigo-600">
        <Sparkles size={26} />
        <span className="text-xl font-semibold tracking-tight text-slate-800">Shree</span>
      </div>

      <div className="relative mx-auto flex max-w-6xl flex-col items-center justify-center gap-10 px-6 pb-16 pt-4 lg:min-h-[calc(100vh-88px)] lg:flex-row lg:justify-between">
        {/* Big wordmark (desktop) */}
        <div className="hidden lg:block">
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.4em] text-slate-400">Admin</p>
          <h2 className="text-8xl font-semibold tracking-tight text-indigo-900">shree</h2>
          <p className="mt-2 text-xs font-medium uppercase tracking-[0.4em] text-slate-400">Control center</p>
        </div>

        {/* Login card */}
        <form
          onSubmit={submit}
          className="w-full max-w-md space-y-5 rounded-2xl border border-white/70 bg-white/70 p-8 shadow-xl shadow-indigo-200/40 backdrop-blur-md"
        >
          <div>
            <h1 className="text-xl font-semibold text-slate-800">Sign in to your account</h1>
            <p className="mt-1 text-sm text-slate-500">Welcome back, enter your details to continue.</p>
          </div>

          <div className="w-fit border-b-2 border-indigo-600 pb-1 text-sm font-medium text-slate-800">
            Email login
          </div>

          <input
            type="email" required placeholder="Email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} className={field}
          />

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'} required placeholder="Password"
              autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className={`${field} pr-11`}
            />
            <button
              type="button" onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-500">
            <input
              type="checkbox" required checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-indigo-600"
            />
            <span>
              I have read and agree to the{' '}
              <a href="#" className="text-indigo-600 hover:underline">Terms of Service</a> and{' '}
              <a href="#" className="text-indigo-600 hover:underline">Privacy Policy</a>
            </span>
          </label>

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          <button
            type="submit" disabled={loading}
            className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 py-3 text-sm font-medium text-white shadow-md shadow-indigo-300/50 transition hover:brightness-105 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
