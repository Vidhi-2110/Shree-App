import { createContext, useContext, useState } from 'react'
import { login as loginRequest } from '../services/endpoints.js'

const AuthContext = createContext(null)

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

  // Throws on failure
  const login = async (email, password) => {
    const { token, user } = await loginRequest(email, password)
    const next = { token, user }
    localStorage.setItem('auth', JSON.stringify(next))
    setAuth(next)
  }

  const logout = () => {
    localStorage.removeItem('auth')
    setAuth(null)
  }

  return (
    <AuthContext.Provider
      value={{ user: auth?.user, token: auth?.token, isAuthenticated: !!auth?.token, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
