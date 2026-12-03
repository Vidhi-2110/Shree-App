import axios from 'axios'

// The one axios instance for the Shree admin API (/admin/v1). Being signed in is a session cookie the browser keeps
// (HttpOnly, so this code never sees it). Every change also sends the CSRF token from sign-in or GET /account/profile,
// kept in memory only: never in localStorage.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/admin/v1',
  withCredentials: true,
})

let csrfToken = null
export const setCsrfToken = (token) => { csrfToken = token ?? null }

const SAFE = new Set(['get', 'head', 'options'])
api.interceptors.request.use((config) => {
  if (csrfToken && !SAFE.has((config.method ?? 'get').toLowerCase())) config.headers['X-CSRF-Token'] = csrfToken
  return config
})

// Errors that matter to the whole app (AuthContext listens): the session ended, or the person must choose their own
// password before anything else.
const listeners = new Set()
export const onSessionEvent = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
const tell = (event) => listeners.forEach((fn) => fn(event))

// Every failed call rejects with an ApiError: the server's friendly `message` (safe to show), its `code`, and `fields`
// for a form ([{ field, rule }]). The server's error envelope is { status: false, code, message, data }.
class ApiError extends Error {
  constructor(message, { code = null, status = 0, fields = [], data = null } = {}) {
    super(message)
    this.code = code
    this.status = status
    this.fields = fields
    this.data = data
  }
}

// A file download (responseType 'blob') still gets its errors as the JSON envelope, inside the blob.
const envelopeOf = async (data) => {
  if (!(data instanceof Blob)) return data
  try { return JSON.parse(await data.text()) } catch { return null }
}

api.interceptors.response.use(undefined, async (error) => {
  const response = error.response
  const body = await envelopeOf(response?.data)
  const code = body?.code ?? null
  const original = error.config
  // The CSRF token belongs to the session; the profile gives a fresh one. Try the change once more with it.
  if (code === 'csrf_invalid' && original && !original.csrfRetried) {
    original.csrfRetried = true
    try {
      const { data } = await api.get('/account/profile')
      setCsrfToken(data.data.csrf_token)
      return await api(original)
    } catch { /* show the original error */ }
  }
  if (code === 'session_expired') tell('signed-out')
  if (code === 'password_change_required') tell('password-change-required')
  const message = body?.message
    || (response ? 'Something went wrong. Please try again.' : 'Could not reach the server. Check your connection and try again.')
  return Promise.reject(new ApiError(message, {
    code, status: response?.status ?? 0, fields: body?.data?.fields ?? [], data: body?.data ?? null,
  }))
})

// Mock mode (VITE_USE_MOCK=true): features answer from src/lib/mock and their own mock.js, with changes kept in memory.
// It's for building screens only: vite.config.js refuses a production build in mock mode.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

// Every feature's api.js goes through this. Mock mode runs mockFn (already in the screen's shape). Real mode runs realFn
// (an axios call), takes `data` out of the server's { status, message, data } envelope and turns it into the screen's
// shape with adapt(data, message).
export async function call(mockFn, realFn, adapt = (data) => data) {
  if (USE_MOCK) {
    await delay(300) // so loading states are visible while building the UI
    return structuredClone(await mockFn())
  }
  const { data: body } = await realFn()
  return adapt(body.data, body.message)
}

// Query parameters without the empty ones.
export const query = (values) => Object.fromEntries(
  Object.entries(values).filter(([, v]) => v !== undefined && v !== null && v !== ''),
)

export default api
