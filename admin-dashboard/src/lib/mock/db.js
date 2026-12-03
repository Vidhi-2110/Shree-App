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

// Every team member starts with this password until they set their own from an invite or reset link.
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

// ---- who is signed in (read from the saved session) ----
const session = () => { try { return JSON.parse(localStorage.getItem('auth'))?.user ?? null } catch { return null } }
export const me = () => session()?.name || 'Admin'
export const myEmail = () => session()?.email ?? ''
export const myRole = () => String(session()?.role).toLowerCase()
export const stamp = () => new Date().toISOString().slice(0, 19) + 'Z'
// Only owners and admins may assign or reopen a ticket (the real backend must check this too).
export const mayAssign = () => ['owner', 'admin'].includes(myRole())
// A developer sees only the tickets assigned to them; owners and admins see all. null = every ticket, a name = only that person's.
export const ticketScope = () => (['developer', 'moderator'].includes(myRole()) ? me() : null)
