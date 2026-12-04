import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { onSessionEvent } from '@/lib/api'
import { resetFilters } from '@/lib/useFilters'
import { confirmCode, getProfile, resendCode, signIn, signOut } from '@/features/auth/api'

const AuthContext = createContext(null)

// The app signs you out after this long without any activity; the server does the same after 30 minutes idle and 12
// hours in all. (Dev override: localStorage 'shree-idle-ms'.)
const idleMs = () => Number(localStorage.getItem('shree-idle-ms')) || 30 * 60 * 1000

// Who is signed in comes from the server (GET /account/profile) when the app opens: nothing about the session is kept in
// the browser except the server's HttpOnly cookie. status: 'loading' until the server answers, then 'ready'.
export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let live = true
    getProfile()
      .then((found) => { if (live) setUser(found) })
      .catch(() => { if (live) setUser(null) })
      .finally(() => { if (live) setStatus('ready') })
    return () => { live = false }
  }, [])

  const forget = useCallback((why) => {
    if (why === 'idle' || why === 'expired') { try { sessionStorage.setItem('signedOut', why) } catch { /* ignore */ } }
    resetFilters() // the next person starts with the default filters
    queryClient.clear() // nothing from this session stays on screen for the next person
    setUser(null)
  }, [queryClient])

  // The server ended the session (idle, 12 hours, signed out elsewhere, removed), or asks for a password first.
  useEffect(() => onSessionEvent((event) => {
    if (event === 'signed-out') forget('expired')
    if (event === 'password-change-required') setUser((current) => current && { ...current, mustChangePassword: true })
  }), [forget])

  // Step 1: email and password -> { loginToken, maskedEmail, testCode } once a 6-digit code has been emailed.
  const startSignIn = (email, password) => signIn({ email, password })
  const sendNewCode = (loginToken) => resendCode({ loginToken })
  // Step 2: the code from the email signs you in.
  const finishSignIn = async (loginToken, code) => setUser(await confirmCode({ loginToken, code }))
  // After a change to your own account (your name, choosing your password): the user as the server answered it.
  const updateUser = (patch) => setUser((current) => current && { ...current, ...patch })

  const logout = useCallback(async (why) => {
    try { await signOut() } catch { /* the session may already be over on the server */ }
    forget(why)
  }, [forget])

  // Sign out after inactivity.
  useEffect(() => {
    if (!user) return undefined
    let timer
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => logout('idle'), idleMs()) }
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']
    events.forEach((e) => window.addEventListener(e, arm, { passive: true }))
    arm()
    return () => { clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, arm)) }
  }, [user, logout])

  return (
    <AuthContext.Provider
      value={{
        user, loading: status === 'loading', isAuthenticated: !!user,
        startSignIn, sendNewCode, finishSignIn, updateUser, logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
