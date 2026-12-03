// Mock only: the in-memory database every feature's mock.js shares, so a change in one place shows up everywhere
// (for example a refund on the Users screen changes Revenue and the passes list). The real backend replaces all of this.
import dashboard from '@/lib/mock/data/dashboard.json'
import aiUsage from '@/lib/mock/data/ai-usage.json'
import revenue from '@/lib/mock/data/revenue.json'
import awsCost from '@/lib/mock/data/aws-cost.json'
import users from '@/lib/mock/data/users.json'
import reportedMessages from '@/lib/mock/data/reported-messages.json'
import plans from '@/lib/mock/data/plans.json'
import team from '@/lib/mock/data/team.json'
import auditLog from '@/lib/mock/data/audit-log.json'
import settings from '@/lib/mock/data/settings.json'

// The raw datasets some screens turn into charts and tables. AWS counts in the profit only once AWS is connected.
export const seeds = { dashboard, aiUsage, awsCost, revenue: { ...revenue, awsConnected: awsCost.connected } }

export const clone = (x) => structuredClone(x)
export const nextId = (list) => Math.max(0, ...list.map((i) => i.id)) + 1

// Every team member in the sample data signs in with this password.
export const MOCK_PASSWORD = 'ChangeMe-12345'
export const randomToken = (prefix) => `${prefix}_${Array.from({ length: 28 }, () => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 57)]).join('')}`

export const db = {
  users: clone(users),
  reportedMessages: clone(reportedMessages),
  plans: clone(plans),
  team: clone(team).map((m) => ({ password: MOCK_PASSWORD, ...m })), // the real backend stores password hashes
  authState: { fails: {}, codes: {} }, // failed attempts per email, and the 6-digit codes waiting to be used
  downloadLog: [], // times of this session's downloads, for the 20 an hour limit
  auditLog: clone(auditLog),
  settings: clone(settings),
  rates: clone(revenue.rates),
  otherCosts: clone(revenue.otherCosts),
  awsBudgets: clone(awsCost.budgets),
}

// ---- who is signed in (mock only: kept in localStorage so a reload stays signed in; the real app keeps nothing) ----
const SESSION_KEY = 'shree-mock-session'
const session = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) } catch { return null } }
export const signedInAs = (user) => {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  else localStorage.removeItem(SESSION_KEY)
}
export const me = () => session()?.name || 'Admin'
export const myId = () => session()?.id
export const myEmail = () => session()?.email ?? ''
export const myRole = () => String(session()?.role).toLowerCase()
export const stamp = () => new Date().toISOString().slice(0, 19) + 'Z'
// Only owners and admins may assign, unassign or reopen a ticket (the server checks this too).
export const mayAssign = () => ['owner', 'admin'].includes(myRole())
// A developer sees only the tickets assigned to them; everyone else sees all. null = every ticket, a name = only theirs.
export const ticketScope = () => (myRole() === 'developer' ? me() : null)

// An invite or a reset hands out a temporary password like the server's (4 groups of 4, 48 hours). Shown to the owner
// only when it couldn't be emailed; in mock mode nothing is emailed, so it is always shown.
export function temporaryPassword(m) {
  m.password = randomToken('tp').slice(3, 19).replace(/(.{4})(?=.)/g, '$1-')
  m.status = 'invited'
  m.temporaryUntil = Date.now() + 48 * 36e5
  return m.password
}
