import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '@/context/AuthContext'

const SIGNED_OUT = {
  idle: 'You were signed out after a period of inactivity. Sign in again.',
  expired: 'Your session has ended. Sign in again.',
}

// The steps of signing in. mode: 'signin' (email and password) -> 'code' (the emailed 6 digits).
export function useLoginFlow(from) {
  const { startSignIn, sendNewCode, finishSignIn } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(null) // { loginToken, maskedEmail, testCode } once a code is on its way
  const [notice, setNotice] = useState(() => {
    try {
      const why = sessionStorage.getItem('signedOut')
      sessionStorage.removeItem('signedOut')
      return SIGNED_OUT[why] ?? ''
    } catch { return '' }
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const run = (fn) => async (e) => {
    e?.preventDefault()
    setError(''); setLoading(true)
    try { await fn() } catch (err) { setError(err.message || 'Something went wrong.') } finally { setLoading(false) }
  }

  const submitPassword = run(async () => {
    setSent(await startSignIn(email, password))
    setPassword(''); setCode(''); setNotice(''); setMode('code')
  })
  const submitCode = run(async () => {
    await finishSignIn(sent.loginToken, code)
    navigate(from, { replace: true })
  })
  const resend = run(async () => {
    setSent(await sendNewCode(sent.loginToken)); setCode(''); setNotice('A new code is on its way.')
  })
  const backToSignIn = () => { setError(''); setNotice(''); setSent(null); setMode('signin') }

  return {
    mode, email, setEmail, password, setPassword, code, setCode, sent, notice, error, loading,
    submitPassword, submitCode, resend, backToSignIn,
  }
}
