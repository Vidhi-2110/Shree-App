// Mock only: sign-in and your own password and name, answered from the shared in-memory database the way the server
// answers (admin API B1). The signed-in person is kept in localStorage so a reload stays signed in (mock only: the real
// app keeps nothing in the browser; the server's session cookie is HttpOnly).
import { db, myEmail, randomToken, signedInAs } from '@/lib/mock/db'
import { addAudit } from '@/lib/mock/audit'

const LOCK_AFTER = 5 // failed attempts
const LOCK_MINUTES = 15
const CODE_MINUTES = 5
const maskMail = (e) => `${e[0]}•••@${e.split('@')[1]}`
const newCode = () => String(100000 + Math.floor(Math.random() * 900000))
const tokens = {} // login token -> email

const userOf = (m) => ({
  id: m.id, name: m.name, email: m.email, role: m.role, mustChangePassword: m.status === 'invited',
  permissions: Object.fromEntries(Object.entries(m.permissions ?? {}).filter(([, level]) => level !== 'none')),
})

const sendCode = (key) => {
  const code = newCode()
  db.authState.codes[key] = { code, expires: Date.now() + CODE_MINUTES * 6e4, tries: 0 }
  return code
}

export function signIn({ email, password }) {
  const key = email.trim().toLowerCase()
  const f = db.authState.fails[key] ?? { count: 0, until: 0 }
  if (f.until > Date.now()) throw new Error(`Too many failed attempts. Try again in ${Math.ceil((f.until - Date.now()) / 6e4)} minutes.`)
  const m = db.team.find((x) => x.email.toLowerCase() === key)
  if (!m || m.status === 'disabled' || !m.password || m.password !== password) {
    f.count += 1
    if (f.count >= LOCK_AFTER) { f.until = Date.now() + LOCK_MINUTES * 6e4; f.count = 0 }
    db.authState.fails[key] = f
    addAudit('admin.login_failed', { type: 'admin', id: m?.id ?? key }, { who: m?.name ?? key })
    throw new Error('Wrong email or password.')
  }
  if (m.status === 'invited' && m.temporaryUntil < Date.now()) {
    throw new Error('Your temporary password has expired (they last 48 hours). Ask an owner to reset your access.')
  }
  db.authState.fails[key] = { count: 0, until: 0 }
  const loginToken = randomToken('lt')
  tokens[loginToken] = key
  return { loginToken, maskedEmail: maskMail(m.email), testCode: sendCode(key) }
}

export function resendCode({ loginToken }) {
  const key = tokens[loginToken]
  if (!key) throw new Error('Sign in with your password first.')
  return { loginToken, maskedEmail: maskMail(key), testCode: sendCode(key) }
}

export function confirmCode({ loginToken, code }) {
  const key = tokens[loginToken]
  const m = db.team.find((x) => x.email.toLowerCase() === key)
  const c = db.authState.codes[key]
  if (!m || !c || c.expires < Date.now()) { delete db.authState.codes[key]; throw new Error('That code has expired. Send a new code.') }
  if (c.code !== code.trim()) {
    c.tries += 1
    addAudit('admin.login_failed', { type: 'admin', id: m.id }, { who: m.name })
    if (c.tries >= LOCK_AFTER) { delete db.authState.codes[key]; throw new Error('Too many wrong codes. Sign in again.') }
    throw new Error('That code is not right.')
  }
  delete db.authState.codes[key] // a code works once
  delete tokens[loginToken]
  m.lastSignIn = new Date().toISOString()
  addAudit('admin.login', { type: 'admin', id: m.id }, { who: m.name })
  const user = userOf(m)
  signedInAs(user)
  return user
}

export function getProfile() {
  const m = db.team.find((x) => x.email.toLowerCase() === myEmail().toLowerCase())
  if (!m || m.status === 'disabled') {
    signedInAs(null)
    throw Object.assign(new Error('Please sign in again.'), { status: 401 })
  }
  return userOf(m)
}

export function signOut() {
  signedInAs(null)
  return null
}

const signedInMember = () => {
  const m = db.team.find((x) => x.email.toLowerCase() === myEmail().toLowerCase())
  if (!m) throw new Error('Sign in again first.')
  return m
}

export function changePassword({ currentPassword, newPassword }) {
  const m = signedInMember()
  if (m.password !== currentPassword) throw new Error('Your current password is wrong.')
  if (newPassword.length < 12) throw new Error('The new password needs 12 or more characters.')
  if (newPassword === currentPassword) throw new Error('Choose a password different from your current one.')
  m.password = newPassword
  if (m.status === 'invited') { m.status = 'active'; m.temporaryUntil = null }
  addAudit('admin.password_change', { type: 'admin', id: m.id })
  signedInAs(userOf(m))
  return null
}

// Only the name can be changed (the email is your sign-in).
export function updateProfile({ name }) {
  const m = signedInMember()
  if (!name.trim()) throw new Error('Enter your name.')
  const was = m.name
  m.name = name.trim()
  addAudit('admin.rename', { type: 'admin', id: m.id }, { changes: [{ field: 'name', before: was, after: m.name }] })
  const user = userOf(m)
  signedInAs(user)
  return user
}
