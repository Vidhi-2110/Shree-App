// Mock only: sign-in, account setup and your own password and name, answered from the shared in-memory database.
import { db, myEmail } from '@/lib/mock/db'
import { addAudit } from '@/lib/mock/audit'

const LOCK_AFTER = 5 // failed attempts
const LOCK_MINUTES = 15
const CODE_MINUTES = 5
const maskMail = (e) => `${e[0]}•••@${e.split('@')[1]}`
const newCode = () => String(100000 + Math.floor(Math.random() * 900000))

export function signIn({ email, password }) {
  const key = email.trim().toLowerCase()
  const f = db.authState.fails[key] ?? { count: 0, until: 0 }
  if (f.until > Date.now()) throw new Error(`Too many failed attempts. Try again in ${Math.ceil((f.until - Date.now()) / 6e4)} minutes.`)
  const m = db.team.find((x) => x.email.toLowerCase() === key)
  if (!m || m.status === 'off' || !m.password || m.password !== password) {
    f.count += 1
    if (f.count >= LOCK_AFTER) { f.until = Date.now() + LOCK_MINUTES * 6e4; f.count = 0 }
    db.authState.fails[key] = f
    addAudit('sign-in-failed', { type: 'team', id: m?.id ?? key }, { who: m?.name ?? key })
    throw new Error('Wrong email or password.')
  }
  db.authState.fails[key] = { count: 0, until: 0 }
  const code = newCode()
  db.authState.codes[key] = { code, expires: Date.now() + CODE_MINUTES * 6e4, tries: 0 }
  return { maskedEmail: maskMail(m.email), testCode: code }
}

export function resendCode({ email }) {
  const key = email.trim().toLowerCase()
  if (!db.authState.codes[key]) throw new Error('Sign in with your password first.')
  const code = newCode()
  db.authState.codes[key] = { code, expires: Date.now() + CODE_MINUTES * 6e4, tries: 0 }
  return { maskedEmail: maskMail(key), testCode: code }
}

export function confirmCode({ email, code }) {
  const key = email.trim().toLowerCase()
  const m = db.team.find((x) => x.email.toLowerCase() === key)
  const c = db.authState.codes[key]
  if (!c || c.expires < Date.now()) { delete db.authState.codes[key]; throw new Error('That code has expired. Send a new code.') }
  if (c.code !== code.trim()) {
    c.tries += 1
    addAudit('sign-in-failed', { type: 'team', id: m.id }, { who: m.name })
    if (c.tries >= LOCK_AFTER) { delete db.authState.codes[key]; throw new Error('Too many wrong codes. Sign in again.') }
    throw new Error('That code is not right.')
  }
  delete db.authState.codes[key] // a code works once
  m.lastSignIn = new Date().toISOString()
  addAudit('sign-in', { type: 'team', id: m.id }, { who: m.name })
  return { token: 'mock-token', user: { name: m.name, email: m.email, role: m.role, permissions: m.permissions } }
}

export function setupAccount({ token, name, password }) {
  const m = db.team.find((x) => x.inviteToken && x.inviteToken === token.trim())
  if (!m) throw new Error('That link is not valid. Ask an owner to send a new one.')
  if (m.inviteExpires < Date.now()) throw new Error('That link has expired (they last 48 hours). Ask an owner to send a new one.')
  if (!name.trim()) throw new Error('Enter your name.')
  if (password.length < 12) throw new Error('The password needs 12 or more characters.')
  const reset = m.inviteToken.startsWith('rs_')
  m.name = name.trim(); m.password = password; m.inviteToken = null; m.inviteExpires = null; m.status = 'active'
  db.authState.fails[m.email.toLowerCase()] = { count: 0, until: 0 }
  addAudit(reset ? 'set-new-password' : 'accept-invite', { type: 'team', id: m.id }, { who: m.name })
  return { ok: true }
}

const signedInMember = () => {
  const m = db.team.find((x) => x.email.toLowerCase() === myEmail().toLowerCase())
  if (!m) throw new Error('Sign in again first.')
  return m
}

export function changePassword({ currentPassword, newPassword }) {
  const m = signedInMember()
  if (m.password !== currentPassword) throw new Error('The current password is not right.')
  if (newPassword.length < 12) throw new Error('The new password needs 12 or more characters.')
  m.password = newPassword
  addAudit('change-password', { type: 'team', id: m.id })
  return { ok: true }
}

// Only the name can be changed (the email is your sign-in).
export function updateProfile({ name }) {
  const m = signedInMember()
  if (!name.trim()) throw new Error('Enter your name.')
  const was = m.name
  m.name = name.trim()
  db.settings.account.profile.name = m.name
  addAudit('change-profile', { type: 'team', id: m.id }, { changes: [{ field: 'name', before: was, after: m.name }] })
  return { name: m.name, email: m.email }
}

