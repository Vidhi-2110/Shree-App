import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import { useSetupAccount } from '@/features/auth/hooks/useSetupAccount'

// The steps of signing in. mode: 'signin' (email and password) -> 'code' (the emailed 6 digits), or 'setup' (an invite or reset link).
export function useLoginFlow(from) {
  const { startSignIn, sendNewCode, finishSignIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const setupAccount = useSetupAccount()

  const [mode, setMode] = useState(params.get('token') ? 'setup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(null) // { maskedEmail, testCode? } once a code is on its way
  const [setup, setSetup] = useState({ token: params.get('token') ?? '', name: '', password: '' })
  const [notice, setNotice] = useState(() => {
    try {
      if (sessionStorage.getItem('signedOutIdle')) { sessionStorage.removeItem('signedOutIdle'); return 'You were signed out after a period of inactivity. Sign in again.' }
    } catch { /* ignore */ }
    return ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
    await setupAccount.mutateAsync(setup)
    setSetup({ token: '', name: '', password: '' })
    setNotice('Your account is ready. Sign in with your email and new password.'); setMode('signin')
  })
  const backToSignIn = () => { setError(''); setNotice(''); setMode('signin') }

  return {
    mode, email, setEmail, password, setPassword, code, setCode, sent, setup, setSetup, notice, error, loading,
    submitPassword, submitCode, submitSetup, resend, backToSignIn,
  }
}
