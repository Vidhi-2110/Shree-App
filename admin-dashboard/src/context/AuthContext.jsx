import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { confirmCode, resendCode, signIn } from '../services/endpoints.js'

const AuthContext = createContext(null)

// The session ends after this long without any activity. (Dev override: localStorage 'shree-idle-ms'.)
const idleMs = () => Number(localStorage.getItem('shree-idle-ms')) || 30 * 60 * 1000

const load = () => {
  try {
    const stored = JSON.parse(localStorage.getItem('auth'))
    // A session saved before permissions existed: the old "admin" role had full access, so it is an owner now.
    if (stored?.user && !stored.user.permissions && String(stored.user.role).toLowerCase() === 'admin') {
      stored.user.role = 'owner'
      localStorage.setItem('auth', JSON.stringify(stored))
    }
    return stored
  } catch { return null }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(load) // { token, user } or null

  // Step 1: email and password. Resolves { maskedEmail, testCode? } once a 6-digit code has been emailed. Throws on failure.
  const startSignIn = (email, password) => signIn({ email, password })
  const sendNewCode = (email) => resendCode({ email })
  // Step 2: the code from the email. Signs you in. Throws on failure.
  const finishSignIn = async (email, code) => {
    const { token, user } = await confirmCode({ email, code })
    const next = { token, user }
    localStorage.setItem('auth', JSON.stringify(next))
    setAuth(next)
  }

  // Change something about the signed-in person (for example their name) without signing in again.
  const updateUser = (patch) => {
    setAuth((current) => {
      const next = { ...current, user: { ...current.user, ...patch } }
      localStorage.setItem('auth', JSON.stringify(next))
      return next
    })
  }

  const logout = useCallback((why) => {
    localStorage.removeItem('auth')
    if (why === 'idle') { try { sessionStorage.setItem('signedOutIdle', '1') } catch { /* ignore */ } }
    setAuth(null)
  }, [])

  // End the session after inactivity.
  useEffect(() => {
    if (!auth?.token) return undefined
    let timer
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => logout('idle'), idleMs()) }
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']
    events.forEach((e) => window.addEventListener(e, arm, { passive: true }))
    arm()
    return () => { clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, arm)) }
  }, [auth?.token, logout])

  return (
    <AuthContext.Provider
      value={{ user: auth?.user, token: auth?.token, isAuthenticated: !!auth?.token, startSignIn, sendNewCode, finishSignIn, updateUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
