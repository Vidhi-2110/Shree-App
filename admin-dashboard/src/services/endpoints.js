// The only file that knows where data comes from.
// Mock mode (default): serves the JSON files in src/data/mock, with changes kept in memory.
// Real mode (VITE_USE_MOCK=false): calls the backend through the axios instance.
// Pages only call these functions, so switching to the real API never touches a page.
import api from './api.js'
import { REPORT_OPEN, REPORT_CLOSED } from '../config/reports.js'
import { DOWNLOAD_LIMIT, DOWNLOAD_REPORTS } from '../config/downloads.js'
import { BUILDERS, lastDataDay } from '../data/downloadsMock.js'
import { TEAM_ROLES } from '../config/permissions.js'
import { toCsv, saveFile } from '../utils/file.js'

import dashboard from '../data/mock/dashboard.json'
import { buildDashboard } from '../data/dashboardMock.js'
import aiUsage from '../data/mock/ai-usage.json'
import { buildAIUsage } from '../data/aiUsageMock.js'
import { listUsers, userDetail, activityGroup, heaviest } from '../data/usersMock.js'
import { passStatus, listPasses, listPlans, extendPass, givePass, endLivePass, recompute } from '../data/passesMock.js'
import { buildRevenue } from '../data/revenueMock.js'
import { buildAWSCost } from '../data/awsCostMock.js'
import revenue from '../data/mock/revenue.json'
import awsCost from '../data/mock/aws-cost.json'
import users from '../data/mock/users.json'
import reportedMessages from '../data/mock/reported-messages.json'
import plans from '../data/mock/plans.json'
import team from '../data/mock/team.json'
import auditLog from '../data/mock/audit-log.json'
import settings from '../data/mock/settings.json'

// AWS counts in the profit only once AWS is connected (the AWS Cost screen says when).
const revenueData = { ...revenue, awsConnected: awsCost.connected }

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const clone = (x) => structuredClone(x)
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const nextId = (list) => Math.max(0, ...list.map((i) => i.id)) + 1

// Mock only: every team member starts with this password until they set their own from an invite or reset link.
export const MOCK_PASSWORD = 'ChangeMe-12345'
const LOCK_AFTER = 5 // failed attempts
const LOCK_MINUTES = 15
const CODE_MINUTES = 5
const randomToken = (prefix) => `${prefix}_${Array.from({ length: 28 }, () => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 57)]).join('')}`
const maskMail = (e) => `${e[0]}•••@${e.split('@')[1]}`

// In-memory copies so create/edit/delete work in mock mode
const db = {
  users: clone(users),
  reportedMessages: clone(reportedMessages),
  plans: clone(plans),
  team: clone(team).map((m) => ({ password: MOCK_PASSWORD, ...m })), // mock only: the real backend stores password hashes
  authState: { fails: {}, codes: {} }, // failed attempts per email, and the 6-digit codes waiting to be used
  downloadLog: [], // times of this session's downloads, for the 20 an hour limit
  auditLog: clone(auditLog),
  settings: clone(settings),
  rates: clone(revenue.rates),
  otherCosts: clone(revenue.otherCosts),
  awsBudgets: clone(awsCost.budgets),
}

// Mock only: the real backend records audit entries itself (who, when and from which IP), and nobody can edit or delete them.
// action: a code from config/audit.js. target: { type, id, userId? }. changes: [{ field, before, after }].
const MOCK_IP = '103.21.58.14'
function addAudit(action, target = {}, { changes = [], reason = '', who } = {}) {
  let name = who ?? 'Admin'
  if (!who) { try { name = JSON.parse(localStorage.getItem('auth'))?.user?.name || name } catch { /* ignore */ } }
  db.auditLog.push({ id: nextId(db.auditLog), at: new Date().toISOString(), who: name, action, target, changes, reason: reason.trim(), ip: MOCK_IP })
}
// Field by field, before to after, for two plain objects (nested keys become "a.b"). Only fields that changed.
const flat = (o, p = '') => Object.entries(o ?? {}).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v)
  ? flat(v, `${p}${k}.`) : [[`${p}${k}`, Array.isArray(v) ? v.join(', ') : v]]))
const shown = (v) => (typeof v === 'string' && v.startsWith('data:') ? '(picture)' : v === null || v === undefined || v === '' ? '—' : v)
const diff = (before, after) => {
  const b = Object.fromEntries(flat(before))
  return flat(after).filter(([k, v]) => String(b[k] ?? '') !== String(v ?? ''))
    .map(([k, v]) => ({ field: k.replace(/([A-Z])/g, ' $1').toLowerCase(), before: shown(b[k]), after: shown(v) }))
}
const fresh = (fields) => Object.entries(fields).map(([field, after]) => ({ field, before: '—', after: shown(after) }))

// Run mockFn in mock mode, otherwise realFn (an axios call) and unwrap .data
async function call(mockFn, realFn) {
  if (USE_MOCK) {
    await delay(300) // so loading states are visible while building the UI
    return clone(await mockFn())
  }
  return (await realFn()).data
}

// ---- Auth ----
// Only invited people can sign in: no public sign-up, no public password reset.
// 1. signIn({ email, password }) checks the password, then a 6-digit code is emailed (5 minutes, used once).
//    -> { maskedEmail, testCode? }. testCode is only sent by a test server without email, so the page can show it.
// 2. confirmCode({ email, code }) -> { token, user: { name, email, role, permissions } }
// Repeated failures lock the account for a while. Every sign-in and failed sign-in is in the audit log.
export const signIn = ({ email, password }) =>
  call(
    () => {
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
      const code = String(100000 + Math.floor(Math.random() * 900000))
      db.authState.codes[key] = { code, expires: Date.now() + CODE_MINUTES * 6e4, tries: 0 }
      return { maskedEmail: maskMail(m.email), testCode: code }
    },
    () => api.post('/auth/login', { email, password }),
  )
// Sends a fresh code to someone who already passed the password step.
export const resendCode = ({ email }) =>
  call(
    () => {
      const key = email.trim().toLowerCase()
      if (!db.authState.codes[key]) throw new Error('Sign in with your password first.')
      const code = String(100000 + Math.floor(Math.random() * 900000))
      db.authState.codes[key] = { code, expires: Date.now() + CODE_MINUTES * 6e4, tries: 0 }
      return { maskedEmail: maskMail(key), testCode: code }
    },
    () => api.post('/auth/code/resend', { email }),
  )
export const confirmCode = ({ email, code }) =>
  call(
    () => {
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
    },
    () => api.post('/auth/code', { email, code }),
  )
// The emailed invite (or reset) link carries the token. Name and a new password of 12+ characters.
export const setupAccount = ({ token, name, password }) =>
  call(
    () => {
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
    },
    () => api.post('/auth/setup', { token, name, password }),
  )

// ---- Read-only modules ----
// Passes running now (live) and passes sold in these dates; users by their last message, as of now. Both follow the market.
export const getDashboard = (filters = {}) =>
  call(
    () => {
      const d = buildDashboard(dashboard, filters)
      const users = db.users.filter((u) => !filters.market || filters.market === 'all' || u.market.toLowerCase() === filters.market)
      const payments = users.flatMap((u) => u.payments)
      const sold = payments.filter((p) => p.paid > 0 && p.status !== 'refunded' && p.when.slice(0, 10) >= d.from && p.when.slice(0, 10) <= d.to).length
      const running = payments.filter((p) => passStatus(p) === 'live').length
      d.kpis = d.kpis.map((k) => (k.title === 'Passes running' ? { ...k, value: String(running), sub: `${sold} sold in these dates` } : k))
      const groups = [['active', 'Active', '≤ 7 days'], ['cooling', 'Cooling', '8–30 days'], ['inactive', 'Inactive', '31–90 days'], ['dormant', 'Dormant', '90+ days'], ['never started', 'Never started', 'under 3 messages']]
      d.lastMessage = groups.map(([group, label, hint]) => ({ group, label, hint, value: users.filter((u) => activityGroup(u) === group).length }))
      return d
    },
    () => api.get('/dashboard', { params: filters }),
  )
export const getAIUsage = (filters = {}) =>
  call(() => ({ ...buildAIUsage(aiUsage, filters), heaviestUsers: heaviest(db.users, 20) }), () => api.get('/ai-usage', { params: filters }))
// filters = { month: 'YYYY-MM', market: 'all' | 'india' | 'overseas' }
export const getRevenue = (filters = {}) =>
  call(() => buildRevenue(revenueData, db, filters), () => api.get('/revenue', { params: filters }))

// Costs that are not AI or AWS (tools, marketing...), and the monthly dollar-to-rupee rate.
const currentUser = () => {
  try { return JSON.parse(localStorage.getItem('auth'))?.user?.name || 'Admin' } catch { return 'Admin' }
}
export const addCost = (data) =>
  call(
    () => {
      const cost = { ...data, id: nextId(db.otherCosts), amount: Number(data.amount), by: currentUser() }
      db.otherCosts.push(cost)
      addAudit('add-cost', { type: 'cost', id: cost.id }, { changes: fresh({ name: data.name, month: data.month, category: data.category, 'amount (₹)': cost.amount }) })
    },
    () => api.post('/revenue/costs', data), // { month, name, category, amount }
  )
export const deleteCost = (id) =>
  call(
    () => {
      const c = db.otherCosts.find((x) => x.id === id)
      db.otherCosts = db.otherCosts.filter((x) => x.id !== id)
      addAudit('delete-cost', { type: 'cost', id }, { changes: [{ field: 'cost', before: `${c?.name} (₹${c?.amount})`, after: 'deleted' }] })
    },
    () => api.delete(`/revenue/costs/${id}`),
  )
export const setRate = (data) =>
  call(
    () => {
      const old = db.rates.find((r) => r.month === data.month)
      db.rates = db.rates.filter((r) => r.month !== data.month)
      db.rates.push({ id: nextId(db.rates), month: data.month, rate: Number(data.rate), source: 'Set by admin', by: currentUser() })
      addAudit('set-rate', { type: 'rate', id: data.month }, { changes: [{ field: `₹ per $ for ${data.month}`, before: old?.rate ?? '—', after: Number(data.rate) }] })
    },
    () => api.put('/revenue/rates', data), // { month, rate }
  )
// filters = { env: 'production' | 'staging', month: 'YYYY-MM' }
export const getAWSCost = (filters = {}) =>
  call(() => buildAWSCost(awsCost, db, filters), () => api.get('/aws-cost', { params: filters }))
// Admin only (the backend must check the role too). data = { monthly, alertPct }
export const updateAWSBudget = (env, data) =>
  call(
    () => {
      const was = db.awsBudgets[env]
      db.awsBudgets[env] = { monthly: Number(data.monthly), alertPct: Number(data.alertPct) }
      addAudit('change-aws-budget', { type: 'budget', id: env }, { changes: diff(was, db.awsBudgets[env]) })
    },
    () => api.put(`/aws-cost/budget/${env}`, data),
  )

// ---- Users (metadata only; emails are masked) ----
// filters = { q, group, status, gender, plan, market, from, to, sort }
export const getUsers = (filters = {}) =>
  call(() => listUsers(db.users, filters), () => api.get('/users', { params: filters }))
export const getUser = (id) =>
  call(
    () => { const d = userDetail(db.users, id); return { ...d, payments: d.payments.map((p) => ({ ...p, pass: passStatus(p) })) } },
    () => api.get(`/users/${id}`), // payments carry pass: live | queued | ended | ended early | refunded
  )

// Support actions. A reason is required and the backend logs every one.
// action: suspend | reactivate | logout | market | delete | refund | extend | complimentary | endPass
// payload: { reason, market?, paymentId?, hours?, plan?, start? ('now' | 'after' the live pass) }
export const userAction = (id, action, payload) =>
  call(
    () => {
      const u = db.users.find((x) => x.id === id)
      if (!payload.reason?.trim()) throw new Error('A reason is required.')
      const was = { status: u.status, market: u.market, plan: u.plan, ends: u.planUntil }
      const changes = []
      const ch = (field, before, after) => changes.push({ field, before: shown(before), after: shown(after) })
      if (action === 'suspend') { u.status = 'Suspended'; ch('status', was.status, u.status) }
      else if (action === 'reactivate') { u.status = 'Active'; ch('status', was.status, u.status) }
      else if (action === 'logout') { ch('phones signed in', u.phones.filter((p) => p.signedIn).length, 0); u.phones.forEach((p) => { p.signedIn = false }) }
      else if (action === 'market') { u.market = payload.market; ch('market', was.market, u.market) }
      else if (action === 'delete') { u.status = 'Deleted'; u.phones.forEach((p) => { p.signedIn = false }); ch('status', was.status, u.status) }
      else if (action === 'refund') {
        // Whole amount back through Razorpay; only for payments taken by our own checkout. The pass it bought goes.
        const p = u.payments.find((x) => x.id === payload.paymentId)
        if (!p || p.status !== 'paid' || !p.through.includes('Razorpay')) throw new Error('Only a paid payment through our checkout can be refunded here.')
        p.status = 'refunded'; p.refundedBy = me()
        recompute(u)
        ch('payment', `₹${p.paid} paid`, 'refunded'); ch('plan', was.plan, u.plan)
      }
      else if (action === 'extend') { extendPass(u, payload.hours); ch('pass ends at', was.ends, u.planUntil) }
      else if (action === 'complimentary') {
        givePass(u, payload.plan, payload.hours, payload.start === 'after')
        ch('plan', was.plan, u.plan); ch('complimentary pass', '—', `${payload.plan} for ${payload.hours} h`); ch('ends at', was.ends, u.planUntil)
      }
      else if (action === 'endPass') { endLivePass(u); ch('plan', was.plan, u.plan); ch('live pass', 'live', 'ended early') }
      const code = { suspend: 'suspend', reactivate: 'reactivate', logout: 'logout-everywhere', market: 'change-market', delete: 'delete-user', refund: 'refund', extend: 'extend-pass', complimentary: 'give-pass', endPass: 'end-pass' }[action]
      addAudit(code, { type: 'user', id: u.id, userId: u.id }, { changes, reason: payload.reason })
    },
    () => api.post(`/users/${id}/actions`, { action, ...payload }),
  )

// ---- Reported messages (tickets) ----
// A report is a ticket. Who reported it is never returned. The list leaves out Shree's message, the user's note and the history;
// opening one (getReportDetail) returns them and is logged in the audit log.
// filters = { market, mine, status ('Open' | 'Resolved' | one status), reason }
const ticketRow = ({ shreeMessage, userNote, history, resolution, persona, ...rest }) => rest // eslint-disable-line no-unused-vars
// Only owners and admins may assign a ticket to someone (the real backend must check this too).
const mayAssign = () => { try { return ['owner', 'admin'].includes(String(JSON.parse(localStorage.getItem('auth'))?.user?.role).toLowerCase()) } catch { return false } }
// A developer sees only the tickets assigned to them; owners and admins see all of them. (The real backend must enforce this.)
const me = () => { try { return JSON.parse(localStorage.getItem('auth'))?.user?.name || 'Admin' } catch { return 'Admin' } }
const myRole = () => { try { return String(JSON.parse(localStorage.getItem('auth'))?.user?.role).toLowerCase() } catch { return '' } }
// null = every ticket; a name = only the tickets assigned to that person
const ticketScope = () => (['developer', 'moderator'].includes(myRole()) ? me() : null)
const stamp = () => new Date().toISOString().slice(0, 19) + 'Z'

export const getReportedMessages = (filters = {}) =>
  call(
    () => db.reportedMessages
      .filter((r) => (
        (!filters.market || filters.market === 'all' || r.market.toLowerCase() === filters.market)
        && (!ticketScope() || r.assignedTo === ticketScope())
        && (!filters.mine || r.assignedTo === me())
        && (!filters.reason || r.reason === filters.reason)
        && (!filters.status
          || (filters.status === 'Open' ? REPORT_OPEN.includes(r.status) : filters.status === 'Resolved' ? REPORT_CLOSED.includes(r.status) : r.status === filters.status))
      ))
      .map(ticketRow),
    () => api.get('/reported-messages', { params: filters }),
  )
export const getReportDetail = (id) =>
  call(
    () => {
      const r = db.reportedMessages.find((x) => x.id === id)
      if (!r || (ticketScope() && r.assignedTo !== ticketScope())) throw new Error('That ticket is not assigned to you.')
      addAudit('open-ticket', { type: 'report', id })
      return r
    },
    () => api.get(`/reported-messages/${id}`), // the backend must write the audit entry here
  )
// data = { assignedTo, status, promptFix, comment }. Assigning emails the assignee a link (never the message).
// Fixed / Won't fix needs a comment: it becomes the resolution and emails whoever assigned it.
export const updateReport = (id, data) =>
  call(
    () => {
      const r = db.reportedMessages.find((x) => x.id === id)
      const who = me(), at = stamp(), comment = (data.comment ?? '').trim()
      const closing = REPORT_CLOSED.includes(data.status)
      if (REPORT_CLOSED.includes(r.status)) throw new Error('This ticket is closed. Reopen it first.')
      if (data.assignedTo && data.assignedTo !== r.assignedTo && !mayAssign()) throw new Error('Only owners and admins can assign a ticket.')
      if (closing && !comment) throw new Error(`${data.status} needs a comment saying what was done.`)
      if (closing && !data.assignedTo && !r.assignedTo) throw new Error('Assign it to someone before closing it.')
      const events = []
      const was = { status: r.status, 'assigned to': r.assignedTo ?? '—', 'prompt fix': r.promptFix ? 'yes' : 'no' }
      if (data.assignedTo && data.assignedTo !== r.assignedTo) {
        r.assignedTo = data.assignedTo; r.assignedAt = at
        events.push(`${who} assigned it to ${data.assignedTo} and emailed them a link`)
        if (r.status === 'New') r.status = 'Assigned'
      }
      if (data.status && data.status !== r.status) { r.status = data.status; events.push(`${who} moved it to ${data.status}`) }
      if (typeof data.promptFix === 'boolean' && data.promptFix !== r.promptFix) {
        r.promptFix = data.promptFix
        events.push(`${who} marked it as ${data.promptFix ? 'needing' : 'not needing'} a prompt fix`)
      }
      if (closing) {
        r.closedAt = at; r.resolution = comment
        events.push(`${who} closed it as ${data.status}: ${comment}`)
      } else if (comment) events.push(`${who} commented: ${comment}`)
      events.forEach((text) => r.history.push({ at, text }))
      addAudit('work-ticket', { type: 'report', id }, { changes: diff(was, { status: r.status, 'assigned to': r.assignedTo ?? '—', 'prompt fix': r.promptFix ? 'yes' : 'no' }), reason: comment })
      return r
    },
    () => api.patch(`/reported-messages/${id}`, data),
  )
// data = { reason, assignedTo }
export const reopenReport = (id, data) =>
  call(
    () => {
      const r = db.reportedMessages.find((x) => x.id === id)
      if (!REPORT_CLOSED.includes(r.status)) throw new Error('Only a closed ticket can be reopened.')
      if (!data.reason?.trim() || !data.assignedTo) throw new Error('A reason and who to assign it to are required.')
      if (!mayAssign()) throw new Error('Only owners and admins can reopen a ticket.')
      const was = { status: r.status, 'assigned to': r.assignedTo ?? '—' }
      r.status = 'Assigned'; r.reopened += 1; r.assignedTo = data.assignedTo; r.assignedAt = stamp(); r.closedAt = null; r.resolution = null
      r.history.push({ at: stamp(), text: `${me()} reopened it (${data.reason.trim()}) and assigned it to ${data.assignedTo}` })
      addAudit('reopen-ticket', { type: 'report', id }, { changes: diff(was, { status: r.status, 'assigned to': r.assignedTo }), reason: data.reason })
      return r
    },
    () => api.post(`/reported-messages/${id}/reopen`, data),
  )

// ---- Plans & passes ----
// Plans: change = admin only (the backend must check). A change to price or limits makes a new version; buyers keep what they bought.
// filters = { market }
export const getPlans = (filters = {}) => call(() => listPlans(db.plans, db.users, filters), () => api.get('/plans', { params: filters }))
const planFor = (id) => db.plans.find((p) => p.id === id)
const planFields = (p) => ({ name: p.name, price: p.price, hours: p.hours, messages: p.messages, dailyLimit: p.dailyLimit, model: p.model, benefits: p.benefits, version: p.version })
const checkReason = (r) => { if (!r || r.trim().length < 5 || r.trim().length > 500) throw new Error('A reason of 5 to 500 characters is required.') }
// data = { name, market, price, hours, messages, dailyLimit, model, benefits: [] } -> a draft until published
export const createPlan = (data) =>
  call(
    () => {
      if (data.benefits.length > 6) throw new Error('Up to 6 benefits.')
      const plan = { ...data, id: nextId(db.plans), code: data.name.toLowerCase().replace(/\s+/g, '-'), status: 'draft', inApp: false, version: 1, stores: { appStore: null, googlePlay: null } }
      db.plans.push(plan)
      addAudit('create-plan', { type: 'plan', id: plan.id }, { changes: diff({}, planFields(plan)) })
      return plan
    },
    () => api.post('/plans', data),
  )
// data = { name, price, hours, messages, dailyLimit, model, benefits, reason } -> new version
export const changePlan = (id, { reason, ...data }) =>
  call(
    () => {
      checkReason(reason)
      if (data.benefits.length > 6) throw new Error('Up to 6 benefits.')
      const plan = planFor(id)
      const was = planFields(plan)
      Object.assign(plan, data, { version: plan.version + 1 })
      addAudit('change-plan', { type: 'plan', id }, { changes: diff(was, planFields(plan)), reason })
      return plan
    },
    () => api.post(`/plans/${id}/versions`, { ...data, reason }),
  )
// data = { appStore, googlePlay } product IDs (empty = not in that store)
export const setPlanStores = (id, data) =>
  call(
    () => {
      const plan = planFor(id)
      const was = plan.stores
      plan.stores = { appStore: data.appStore?.trim() || null, googlePlay: data.googlePlay?.trim() || null }
      addAudit('set-store-products', { type: 'plan', id }, { changes: diff(was, plan.stores) })
      return plan
    },
    () => api.put(`/plans/${id}/stores`, data),
  )
// action: 'publish' | 'show' | 'hide' | 'retire' (retired plans are never deleted; passes already sold run on)
export const planAction = (id, action) =>
  call(
    () => {
      const plan = planFor(id)
      const was = { status: plan.status, 'in app': plan.inApp ? 'shown' : 'hidden' }
      if (action === 'publish') plan.status = 'active'
      else if (action === 'retire') { plan.status = 'retired'; plan.inApp = false }
      else if (plan.status !== 'active') throw new Error('Only an active plan can be shown in the app.')
      else plan.inApp = action === 'show'
      addAudit(`${action}-plan`, { type: 'plan', id }, { changes: diff(was, { status: plan.status, 'in app': plan.inApp ? 'shown' : 'hidden' }) })
      return plan
    },
    () => api.post(`/plans/${id}/${action}`),
  )
// filters = { plan, status, kind ('paid' | 'given'), market }
export const getPasses = (filters = {}) =>
  call(() => listPasses(db.users, filters), () => api.get('/passes', { params: filters }))

// ---- Team (owners only; the backend must check) ----
// member = { id, name, email, role, status: 'active' | 'invited' | 'off', lastSignIn, permissions: { screen: 'none' | 'view' | 'change' } }
// A role is only a starting point; the permissions decide what the person may use.
const teamView = ({ password, inviteToken, inviteExpires, ...m }) => m // eslint-disable-line no-unused-vars
export const getTeam = () => call(() => db.team.map(teamView), () => api.get('/team'))
const teamMember = (id) => db.team.find((x) => x.id === id)
// data = { email, name, role, permissions }. The email carries a one-time link (48 hours) to choose a password.
export const inviteMember = ({ email, name, role, permissions }) =>
  call(
    () => {
      if (!TEAM_ROLES.includes(role)) throw new Error('Choose a role.')
      if (db.team.some((m) => m.email.toLowerCase() === email.toLowerCase())) throw new Error('That email is already on the team.')
      const member = { id: nextId(db.team), name: name.trim(), email: email.trim(), role, status: 'invited', lastSignIn: null, permissions, password: null, inviteToken: randomToken('iv'), inviteExpires: Date.now() + 48 * 36e5 }
      db.team.push(member)
      addAudit('invite', { type: 'team', id: member.id }, { changes: fresh({ email: member.email, role }) })
      return { ...teamView(member), testToken: member.inviteToken } // testToken: only a test server without email returns it
    },
    () => api.post('/team/invite', { email, name, role, permissions }),
  )
// data = { role?, permissions? }
export const updateMember = (id, data) =>
  call(
    () => {
      const m = teamMember(id)
      const was = { role: m.role, ...m.permissions }
      Object.assign(m, data)
      addAudit('change-permissions', { type: 'team', id }, { changes: diff(was, { role: m.role, ...m.permissions }) })
      return m
    },
    () => api.patch(`/team/${id}`, data),
  )
// on: true turns the person back on, false turns them off (they are signed out and cannot sign in)
export const setMemberOn = (id, on) =>
  call(
    () => {
      const m = teamMember(id)
      const was = m.status
      m.status = on ? (m.lastSignIn ? 'active' : 'invited') : 'off'
      addAudit(on ? 'turn-on' : 'turn-off', { type: 'team', id }, { changes: [{ field: 'status', before: was, after: m.status }] })
      return m
    },
    () => api.post(`/team/${id}/${on ? 'on' : 'off'}`),
  )
// The password stops working and a new one-time link (48 hours) is emailed.
export const resetMember = (id) =>
  call(
    () => {
      const m = teamMember(id)
      const was = m.status
      m.status = 'invited'; m.password = null // the old password stops working
      m.inviteToken = randomToken('rs'); m.inviteExpires = Date.now() + 48 * 36e5
      addAudit('reset-password', { type: 'team', id }, { changes: [{ field: 'status', before: was, after: 'invited' }] })
      return { ...teamView(m), testToken: m.inviteToken }
    },
    () => api.post(`/team/${id}/reset`),
  )

// ---- Audit log: filters = { who, action (a code), from, to } (all optional, dates are YYYY-MM-DD). Newest first. Read only. ----
export const getAuditLog = (filters = {}) =>
  call(
    () => db.auditLog
      .filter((e) => (!filters.who || e.who === filters.who) && (!filters.action || e.action === filters.action)
        && (!filters.from || e.at.slice(0, 10) >= filters.from) && (!filters.to || e.at.slice(0, 10) <= filters.to))
      .sort((a, b) => b.at.localeCompare(a.at)),
    () => api.get('/audit-log', { params: filters }),
  )

// ---- Downloads ----
// CSV files for the chosen market and dates. No chat text or full emails. 20 an hour per person; every download is in the audit log.
// getDownloadInfo -> { through: 'YYYY-MM-DD' (newest day with data), used: downloads in the last hour, limit }
export const getDownloadInfo = () =>
  call(
    () => ({ through: lastDataDay(dashboard), used: db.downloadLog.filter((t) => Date.now() - t < 36e5).length, limit: DOWNLOAD_LIMIT }),
    () => api.get('/downloads/info'),
  )
// id: a report id from config/downloads.js. params = { market: 'all' | 'india' | 'overseas', from, to } (YYYY-MM-DD)
// The real backend answers GET /downloads/:id?market=&from=&to= with the CSV file, checks access, and audits it.
export async function downloadReport(id, params) {
  const report = DOWNLOAD_REPORTS.find((r) => r.id === id)
  if (!USE_MOCK) {
    const { data } = await api.get(`/downloads/${id}`, { params, responseType: 'blob' })
    return saveFile(`${id}-${params.from}-to-${params.to}.csv`, data)
  }
  await delay(300)
  db.downloadLog = db.downloadLog.filter((t) => Date.now() - t < 36e5)
  if (db.downloadLog.length >= DOWNLOAD_LIMIT) throw new Error(`You have reached ${DOWNLOAD_LIMIT} downloads in the last hour. Try again later.`)
  const rows = BUILDERS[id]({ ...params, onlyAssignedTo: ticketScope() }, { dashboard, aiUsage, revenue: revenueData, buildRevenue, db })
  if (!rows.length) throw new Error('There is nothing in those dates for this market.')
  db.downloadLog.push(Date.now())
  addAudit('download', { type: 'report file', id }, { changes: fresh({ report: report.name, market: params.market, from: params.from, to: params.to, rows: rows.length }) })
  saveFile(`${id}-${params.from}-to-${params.to}.csv`, toCsv(rows))
  return { rows: rows.length }
}

// ---- Settings ----
// Every card saves on its own, with a reason, and reaches the app at once. Admin only (the backend must check).
// getSettings -> { account: { profile }, cards: { key: { by, at, value } }, terms: { current, history, emailJob } }
export const getSettings = () =>
  call(
    () => {
      const st = db.settings
      st.cards.awsBudget.value = { production: db.awsBudgets.production.monthly, staging: db.awsBudgets.staging.monthly, alertPct: db.awsBudgets.production.alertPct }
      if (st.terms.emailJob) {
        const j = st.terms.emailJob // 1,500 a day: the first batch goes out at once
        j.sent = Math.min(j.total, 1500 * (1 + Math.floor((Date.now() - Date.parse(j.startedAt)) / 864e5)))
      }
      return st
    },
    () => api.get('/settings'),
  )
// Your own profile: only the name can be changed (the email is your sign-in). data = { name } -> { name, email }
export const updateProfile = ({ name }) =>
  call(
    () => {
      let email = ''
      try { email = JSON.parse(localStorage.getItem('auth'))?.user?.email ?? '' } catch { /* ignore */ }
      const m = db.team.find((x) => x.email.toLowerCase() === email.toLowerCase())
      if (!m) throw new Error('Sign in again first.')
      if (!name.trim()) throw new Error('Enter your name.')
      const was = m.name
      m.name = name.trim()
      db.settings.account.profile.name = m.name
      addAudit('change-profile', { type: 'team', id: m.id }, { changes: [{ field: 'name', before: was, after: m.name }] })
      return { name: m.name, email: m.email }
    },
    () => api.put('/auth/profile', { name }),
  )
// Under your name: the current password and a new one (12+ characters).
export const changePassword = ({ currentPassword, newPassword }) =>
  call(
    () => {
      let email = ''
      try { email = JSON.parse(localStorage.getItem('auth'))?.user?.email ?? '' } catch { /* ignore */ }
      const m = db.team.find((x) => x.email.toLowerCase() === email.toLowerCase())
      if (!m) throw new Error('Sign in again first.')
      if (m.password !== currentPassword) throw new Error('The current password is not right.')
      if (newPassword.length < 12) throw new Error('The new password needs 12 or more characters.')
      m.password = newPassword
      addAudit('change-password', { type: 'team', id: m.id })
      return { ok: true }
    },
    () => api.put('/auth/password', { currentPassword, newPassword }),
  )

const whole = (v, min, max, name) => {
  const n = Number(v)
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}.`)
  return n
}
const ver = (v, name) => { if (!/^\d+(\.\d+){1,2}$/.test(v.trim())) throw new Error(`${name} must look like 1.2.0.`); return v.trim() }
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d } return 0 }
const link = (v, name) => { if (v && !v.trim().startsWith('https://')) throw new Error(`${name} must start with https://`); return (v ?? '').trim() }
const checks = {
  appVersion: (v) => {
    const out = {}
    for (const [k, label] of [['android', 'Android'], ['ios', 'iPhone']]) {
      const newest = ver(v[k].newest, `${label} newest version`), oldest = ver(v[k].oldest, `${label} oldest allowed`)
      if (cmp(oldest, newest) > 0) throw new Error(`${label}: the oldest allowed version can't be newer than the newest.`)
      out[k] = { newest, oldest, storeLink: link(v[k].storeLink, `${label} store link`) }
    }
    return out
  },
  features: (v) => ({ reportMessage: !!v.reportMessage, voiceInput: !!v.voiceInput }),
  maintenance: (v) => ({ on: !!v.on }),
  shareText: (v) => {
    if (!v.text.includes('{link}')) throw new Error('The share text must contain {link}; it becomes the store link.')
    return { text: v.text.trim() }
  },
  supportEmail: (v) => {
    const email = v.email.trim()
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('That is not an email address.')
    return { email }
  },
  shreeProfile: (v) => {
    if (!v.name.trim()) throw new Error('Shree needs a name.')
    return { ...v, name: v.name.trim(), label: v.label.trim(), about: v.about.trim(), hometown: v.hometown.trim() }
  },
  messagesPerMinute: (v) => ({ value: whole(v.value, 1, 120, 'Messages per minute') }),
  replyWait: (v) => ({ ms: whole(v.ms, 400, 10000, 'Reply wait') }),
  longestWait: (v, cards) => {
    const ms = whole(v.ms, 1000, 30000, 'Longest wait')
    if (ms < cards.replyWait.value.ms) throw new Error("The longest wait can't be shorter than the reply wait.")
    return { ms }
  },
  payments: (v) => ({ razorpayOnAndroid: !!v.razorpayOnAndroid }),
  awsBudget: (v) => ({
    production: whole(v.production, 1, 100000, 'Production budget'), staging: whole(v.staging, 1, 100000, 'Staging budget'),
    alertPct: whole(v.alertPct, 1, 100, 'Alert level'),
  }),
}
// key: a card in getSettings().cards. value: that card's new value. reason: 5 to 500 characters.
export const saveSetting = (key, value, reason) =>
  call(
    () => {
      if (!reason || reason.trim().length < 5 || reason.trim().length > 500) throw new Error('A reason of 5 to 500 characters is required.')
      const st = db.settings
      const clean = checks[key](value, st.cards)
      if (key === 'awsBudget') st.cards.awsBudget.value = { production: db.awsBudgets.production.monthly, staging: db.awsBudgets.staging.monthly, alertPct: db.awsBudgets.production.alertPct }
      const was = st.cards[key].value
      if (key === 'awsBudget') {
        db.awsBudgets.production = { monthly: clean.production, alertPct: clean.alertPct }
        db.awsBudgets.staging = { monthly: clean.staging, alertPct: clean.alertPct }
      }
      st.cards[key] = { by: me(), at: stamp(), value: clean }
      addAudit('change-setting', { type: 'setting', id: key }, { changes: diff(was, clean).map((c) => (['value', 'ms'].includes(c.field) ? { ...c, field: key.replace(/([A-Z])/g, ' $1').toLowerCase() } : c)), reason })
      return st.cards[key]
    },
    () => api.put(`/settings/${key}`, { value, reason }),
  )
// data = { terms, privacy, reason, emailUsers }. Published versions are never changed afterwards.
export const publishTerms = ({ terms, privacy, reason, emailUsers }) =>
  call(
    () => {
      if (!reason || reason.trim().length < 5) throw new Error('A reason of at least 5 characters is required.')
      if (!terms.trim() || !privacy.trim()) throw new Error('Both texts are needed.')
      const t = db.settings.terms
      const day = stamp().slice(0, 10)
      const n = t.history.filter((h) => h.version.startsWith(day)).length + (t.current.version.startsWith(day) ? 1 : 0)
      t.history.unshift(t.current)
      const oldVersion = t.current.version
      t.current = { version: n ? `${day}-${n + 1}` : day, publishedBy: me(), at: stamp(), terms, privacy, reason: reason.trim() }
      t.emailJob = emailUsers ? { version: t.current.version, total: db.users.length * 330, sent: 1500, startedAt: new Date().toISOString() } : null
      addAudit('publish-terms', { type: 'terms', id: t.current.version }, { changes: [{ field: 'version', before: oldVersion, after: t.current.version }], reason })
      return t
    },
    () => api.post('/settings/terms', { terms, privacy, reason, emailUsers }),
  )

