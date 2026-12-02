import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Eye, EyeOff, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { MOCK_PASSWORD, USE_MOCK, setupAccount } from '../services/endpoints.js'

const field =
  'w-full rounded-lg bg-slate-100/80 px-4 py-3 text-sm text-slate-800 outline-none ring-1 ring-transparent placeholder:text-slate-400 focus:bg-white focus:ring-indigo-300'
const primary =
  'w-full rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 py-3 text-sm font-medium text-white shadow-md shadow-indigo-300/50 transition hover:brightness-105 disabled:opacity-60'
const linkBtn = 'text-sm text-indigo-600 hover:underline'

function PasswordInput({ value, onChange, placeholder, autoComplete, minLength }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'} required placeholder={placeholder} autoComplete={autoComplete} minLength={minLength}
        value={value} onChange={onChange} className={`${field} pr-11`}
      />
      <button
        type="button" onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

export default function Login() {
  const { startSignIn, sendNewCode, finishSignIn, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from || '/'
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('token') ? 'setup' : 'signin') // 'signin' | 'code' | 'setup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(null) // { maskedEmail, testCode? } once a code is on its way
  const [setup, setSetup] = useState({ token: params.get('token') ?? '', name: '', password: '' })
  const [notice, setNotice] = useState(() => {
    try { if (sessionStorage.getItem('signedOutIdle')) { sessionStorage.removeItem('signedOutIdle'); return 'You were signed out after a period of inactivity. Sign in again.' } } catch { /* ignore */ }
    return ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to={from} replace />

  const run = (fn) => async (e) => {
    e?.preventDefault()
    setError(''); setLoading(true)
    try { await fn() } catch (err) { setError(err.response?.data?.message || err.message || 'Something went wrong.') } finally { setLoading(false) }
  }

  const submitPassword = run(async () => {
    setSent(await startSignIn(email, password))
    setPassword(''); setCode(''); setNotice(''); setMode('code')
  })
  const submitCode = run(async () => {
    await finishSignIn(email, code)
    navigate(from, { replace: true })
  })
  const resend = run(async () => {
    setSent(await sendNewCode(email)); setCode(''); setNotice('A new code is on its way.')
  })
  const submitSetup = run(async () => {
    await setupAccount(setup)
    setSetup({ token: '', name: '', password: '' })
    setNotice('Your account is ready. Sign in with your email and new password.'); setMode('signin')
  })

  const titles = {
    signin: ['Sign in to your account', 'Only invited people can sign in.'],
    code: ['Check your email', `We emailed a 6-digit code to ${sent?.maskedEmail}. It works for 5 minutes and only once.`],
    setup: ['Set up your account', 'Paste your invite or reset link token, then choose a name and a new password.'],
  }[mode]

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

        {/* Card */}
        <form
          onSubmit={{ signin: submitPassword, code: submitCode, setup: submitSetup }[mode]}
          className="w-full max-w-md space-y-5 rounded-2xl border border-white/70 bg-white/70 p-8 shadow-xl shadow-indigo-200/40 backdrop-blur-md"
        >
          <div>
            <h1 className="text-xl font-semibold text-slate-800">{titles[0]}</h1>
            <p className="mt-1 text-sm text-slate-500">{titles[1]}</p>
          </div>

          {notice && <p role="status" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">{notice}</p>}

          {mode === 'signin' && (
            <>
              <input
                type="email" required placeholder="Email" autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} className={field}
              />
              <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
              {USE_MOCK && <p className="text-xs text-slate-400">Test panel: team members start with the password {MOCK_PASSWORD}</p>}
            </>
          )}

          {mode === 'code' && (
            <>
              {sent?.testCode && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  Test server without email: your code is <strong>{sent.testCode}</strong>
                </p>
              )}
              <input
                inputMode="numeric" autoComplete="one-time-code" required maxLength={6} pattern="\d{6}" placeholder="6-digit code"
                aria-label="Code from the email" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={`${field} text-center text-lg tracking-[0.5em]`}
              />
            </>
          )}

          {mode === 'setup' && (
            <>
              <input required placeholder="Invite or reset token" aria-label="Invite or reset token" value={setup.token}
                onChange={(e) => setSetup({ ...setup, token: e.target.value })} className={field} />
              <input required placeholder="Your name" aria-label="Your name" autoComplete="name" value={setup.name}
                onChange={(e) => setSetup({ ...setup, name: e.target.value })} className={field} />
              <PasswordInput value={setup.password} onChange={(e) => setSetup({ ...setup, password: e.target.value })}
                placeholder="New password (12+ characters)" autoComplete="new-password" minLength={12} />
            </>
          )}

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          <button type="submit" disabled={loading} className={primary}>
            {loading ? 'Please wait...' : { signin: 'Next', code: 'Sign in', setup: 'Continue' }[mode]}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {mode === 'signin' && <button type="button" className={linkBtn} onClick={() => { setError(''); setNotice(''); setMode('setup') }}>I have an invite or reset link</button>}
            {mode === 'code' && (
              <>
                <button type="button" className={linkBtn} onClick={resend} disabled={loading}>Didn&apos;t get it? Send a new code</button>
                <button type="button" className={linkBtn} onClick={() => { setError(''); setNotice(''); setMode('signin') }}>Back</button>
              </>
            )}
            {mode === 'setup' && <button type="button" className={linkBtn} onClick={() => { setError(''); setMode('signin') }}>Back to sign in</button>}
          </div>
          {mode === 'signin' && <p className="text-xs text-slate-400">Forgot your password? Ask an owner to reset it from the Team page; you will get a new link by email.</p>}
        </form>
      </div>
    </div>
  )
}
