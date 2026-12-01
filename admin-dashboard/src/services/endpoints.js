// The only file that knows where data comes from.
// Mock mode (default): serves the JSON files in src/data/mock, with changes kept in memory.
// Real mode (VITE_USE_MOCK=false): calls the backend through the axios instance.
// Pages only call these functions, so switching to the real API never touches a page.
import api from './api.js'
import { REPORTS } from '../config/reports.js'
import { toCsv, saveFile } from '../utils/file.js'

import dashboard from '../data/mock/dashboard.json'
import { buildDashboard } from '../data/dashboardMock.js'
import aiUsage from '../data/mock/ai-usage.json'
import { buildAIUsage } from '../data/aiUsageMock.js'
import { listUsers, userDetail, maskEmail } from '../data/usersMock.js'
import { buildRevenue } from '../data/revenueMock.js'
import { buildAWSCost } from '../data/awsCostMock.js'
import revenue from '../data/mock/revenue.json'
import awsCost from '../data/mock/aws-cost.json'
import users from '../data/mock/users.json'
import reportedMessages from '../data/mock/reported-messages.json'
import plans from '../data/mock/plans.json'
import team from '../data/mock/team.json'
import downloads from '../data/mock/downloads.json'
import auditLog from '../data/mock/audit-log.json'
import settings from '../data/mock/settings.json'
import auth from '../data/mock/auth.json'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const clone = (x) => structuredClone(x)
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const nextId = (list) => Math.max(0, ...list.map((i) => i.id)) + 1

// In-memory copies so create/edit/delete work in mock mode
const db = {
  users: clone(users),
  reportedMessages: clone(reportedMessages),
  plans: clone(plans),
  team: clone(team),
  downloads: clone(downloads),
  auditLog: clone(auditLog),
  settings: clone(settings),
  rates: clone(revenue.rates),
  otherCosts: clone(revenue.otherCosts),
  awsBudgets: clone(awsCost.budgets),
}

// Mock only: the real backend records audit entries itself.
function addAudit(action, target) {
  let user = 'Admin'
  try { user = JSON.parse(localStorage.getItem('auth'))?.user?.name || user } catch { /* ignore */ }
  db.auditLog.push({ id: nextId(db.auditLog), user, action, target, date: new Date().toISOString() })
}

// Run mockFn in mock mode, otherwise realFn (an axios call) and unwrap .data
async function call(mockFn, realFn) {
  if (USE_MOCK) {
    await delay(300) // so loading states are visible while building the UI
    return clone(await mockFn())
  }
  return (await realFn()).data
}

// ---- Auth ----
export const login = (email, password) =>
  call(
    () => {
      // Mock only: an email starting with "moderator" or "support" signs in with that role, anything else is admin.
      const role = ['moderator', 'support'].find((r) => email.toLowerCase().startsWith(r)) ?? auth.user.role
      return { ...auth, user: { ...auth.user, email, role } }
    },
    () => api.post('/auth/login', { email, password }), // -> { token, user: { name, email, role } }
  )

// ---- Read-only modules ----
export const getDashboard = (filters = {}) =>
  call(() => buildDashboard(dashboard, filters), () => api.get('/dashboard', { params: filters }))
export const getAIUsage = (filters = {}) =>
  call(() => buildAIUsage(aiUsage, filters), () => api.get('/ai-usage', { params: filters }))
// filters = { month: 'YYYY-MM', market: 'all' | 'india' | 'overseas' }
export const getRevenue = (filters = {}) =>
  call(() => buildRevenue(revenue, db, filters), () => api.get('/revenue', { params: filters }))

// Costs that are not AI or AWS (tools, marketing...), and the monthly dollar-to-rupee rate.
const currentUser = () => {
  try { return JSON.parse(localStorage.getItem('auth'))?.user?.name || 'Admin' } catch { return 'Admin' }
}
export const addCost = (data) =>
  call(
    () => {
      db.otherCosts.push({ ...data, id: nextId(db.otherCosts), amount: Number(data.amount), by: currentUser() })
      addAudit('Update', `Added cost ${data.name} (${data.month})`)
    },
    () => api.post('/revenue/costs', data), // { month, name, category, amount }
  )
export const deleteCost = (id) =>
  call(
    () => {
      const c = db.otherCosts.find((x) => x.id === id)
      db.otherCosts = db.otherCosts.filter((x) => x.id !== id)
      addAudit('Update', `Deleted cost ${c?.name}`)
    },
    () => api.delete(`/revenue/costs/${id}`),
  )
export const setRate = (data) =>
  call(
    () => {
      db.rates = db.rates.filter((r) => r.month !== data.month)
      db.rates.push({ id: nextId(db.rates), month: data.month, rate: Number(data.rate), source: 'Set by admin', by: currentUser() })
      addAudit('Update', `Dollar rate ${data.month}: ₹${data.rate}`)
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
      db.awsBudgets[env] = { monthly: Number(data.monthly), alertPct: Number(data.alertPct) }
      addAudit('Update', `AWS budget (${env}): ${data.monthly}, alert at ${data.alertPct}%`)
    },
    () => api.put(`/aws-cost/budget/${env}`, data),
  )

// ---- Users (metadata only; emails are masked) ----
// filters = { q, group, status, gender, plan, market, from, to, sort }
export const getUsers = (filters = {}) =>
  call(() => listUsers(db.users, filters), () => api.get('/users', { params: filters }))
export const getUser = (id) =>
  call(() => userDetail(db.users, id), () => api.get(`/users/${id}`))

// Support actions. A reason is required and the backend logs every one.
// action: suspend | reactivate | logout | market | delete | refund | extend | complimentary | endPass
// payload: { reason, market?, paymentId?, hours?, plan? }
export const userAction = (id, action, payload) =>
  call(
    () => {
      const u = db.users.find((x) => x.id === id)
      if (!payload.reason?.trim()) throw new Error('A reason is required.')
      const now = Date.parse('2026-11-30T18:00:00Z')
      const iso = (ts) => new Date(ts).toISOString().slice(0, 19)
      let audit = 'Update'
      if (action === 'suspend') { u.status = 'Suspended'; audit = 'Suspend' }
      else if (action === 'reactivate') { u.status = 'Active'; audit = 'Reactivate' }
      else if (action === 'logout') u.phones.forEach((p) => { p.signedIn = false })
      else if (action === 'market') u.market = payload.market
      else if (action === 'delete') { u.status = 'Deleted'; u.phones.forEach((p) => { p.signedIn = false }); audit = 'Delete' }
      else if (action === 'refund') {
        // Whole amount back through Razorpay; only for payments taken by our own checkout. The pass it bought goes.
        const p = u.payments.find((x) => x.id === payload.paymentId)
        if (!p || p.status !== 'paid' || !p.through.includes('Razorpay')) throw new Error('Only a paid payment through our checkout can be refunded here.')
        p.status = 'refunded'; p.refundedBy = 'admin'
        if (u.planUntil === p.to) { u.plan = 'Free'; u.planUntil = null }
        audit = 'Refund'
      }
      else if (action === 'extend') {
        if (!u.planUntil) throw new Error('There is no live pass to extend.')
        u.planUntil = iso(Date.parse(u.planUntil) + Number(payload.hours) * 36e5)
      } else if (action === 'complimentary') {
        u.plan = payload.plan
        u.planUntil = iso(now + Number(payload.hours) * 36e5)
        u.payments.push({ id: `c${Date.now()}`, when: iso(now), plan: payload.plan, paid: 0, through: 'Complimentary', status: 'paid', from: iso(now), to: u.planUntil })
      } else if (action === 'endPass') {
        if (!u.planUntil) throw new Error('There is no live pass to end.')
        u.plan = 'Free'; u.planUntil = null
      }
      addAudit(audit, `User ${maskEmail(u.email)}: ${action} (${payload.reason.trim()})`)
    },
    () => api.post(`/users/${id}/actions`, { action, ...payload }),
  )

// ---- Reported messages ----
// The list does not include the conversation. Opening one (getReportDetail) is logged in the audit log.
export const getReportedMessages = (filters = {}) =>
  call(
    () => db.reportedMessages
      .filter((r) => (!filters.status || r.status === filters.status) && (!filters.reason || r.reason === filters.reason))
      .map(({ conversation, ...rest }) => rest), // eslint-disable-line no-unused-vars
    () => api.get('/reported-messages', { params: filters }),
  )
export const getReportDetail = (id) =>
  call(
    () => {
      const r = db.reportedMessages.find((x) => x.id === id)
      addAudit('Open conversation', `Report #${id} (${r.user})`)
      return r
    },
    () => api.get(`/reported-messages/${id}`), // the backend must write the audit entry here
  )
// status: 'Reviewed' | 'Resolved'
export const updateMessageStatus = (id, status) =>
  call(
    () => {
      const r = db.reportedMessages.find((x) => x.id === id)
      r.status = status
      addAudit(status === 'Reviewed' ? 'Review' : 'Resolve', `Report #${id}`)
      return { id, status }
    },
    () => api.patch(`/reported-messages/${id}`, { status }),
  )

// ---- Plans ----
export const getPlans = () => call(() => db.plans, () => api.get('/plans'))
export const createPlan = (data) =>
  call(
    () => {
      const plan = { ...data, id: nextId(db.plans), subscribers: 0 }
      db.plans.push(plan)
      addAudit('Update', `Created plan ${plan.name}`)
      return plan
    },
    () => api.post('/plans', data),
  )
export const updatePlan = (id, data) =>
  call(
    () => {
      const plan = db.plans.find((p) => p.id === id)
      Object.assign(plan, data)
      addAudit('Update', `${plan.name} plan`)
      return plan
    },
    () => api.put(`/plans/${id}`, data),
  )

// ---- Team ----
export const getTeam = () => call(() => db.team, () => api.get('/team'))
export const inviteMember = ({ email, role }) =>
  call(
    () => {
      const member = { id: nextId(db.team), name: email.split('@')[0], email, role, status: 'Pending' }
      db.team.push(member)
      addAudit('Invite', email)
      return member
    },
    () => api.post('/team/invite', { email, role }),
  )
export const updateMemberRole = (id, role) =>
  call(
    () => {
      const m = db.team.find((x) => x.id === id)
      m.role = role
      addAudit('Update', `${m.email} role to ${role}`)
      return m
    },
    () => api.patch(`/team/${id}`, { role }),
  )
export const removeMember = (id) =>
  call(
    () => {
      const m = db.team.find((x) => x.id === id)
      db.team = db.team.filter((x) => x.id !== id)
      addAudit('Remove', `Team member ${m.email}`)
      return { ok: true }
    },
    () => api.delete(`/team/${id}`),
  )

// ---- Audit log: filters = { user, action, from, to } (all optional, dates are YYYY-MM-DD) ----
export const getAuditLog = (filters = {}) =>
  call(
    () => db.auditLog.filter((e) => {
      if (filters.user && e.user !== filters.user) return false
      if (filters.action && e.action !== filters.action) return false
      const day = e.date.slice(0, 10)
      if (filters.from && day < filters.from) return false
      if (filters.to && day > filters.to) return false
      return true
    }),
    () => api.get('/audit-log', { params: filters }),
  )

// ---- Downloads ----
export const getDownloads = () => call(() => db.downloads, () => api.get('/downloads'))
export const createExport = ({ report, format }) =>
  call(
    () => {
      const entry = {
        id: nextId(db.downloads), report, format,
        name: REPORTS.find((r) => r.value === report)?.label ?? report,
        date: new Date().toISOString(), size: '—',
      }
      db.downloads.unshift(entry)
      addAudit('Export', `${entry.name} (${format})`)
      return entry
    },
    () => api.post('/downloads', { report, format }),
  )
export async function downloadExport(entry) {
  if (!USE_MOCK) {
    const { data } = await api.get(`/downloads/${entry.id}/file`, { responseType: 'blob' })
    return saveFile(`${entry.report}.${entry.format.toLowerCase()}`, data)
  }
  if (entry.format !== 'CSV') throw new Error('PDF export needs the real backend.')
  const rows = {
    'ai-usage': aiUsage.perDay,
    'aws-cost': buildAWSCost(awsCost, db).daily,
    revenue: buildRevenue(revenue, db).monthRows,
    reports: db.reportedMessages.map(({ conversation, ...rest }) => rest), // eslint-disable-line no-unused-vars
  }[entry.report]
  saveFile(`${entry.report}.csv`, toCsv(rows ?? []))
}

// ---- Settings ----
export const getSettings = () => call(() => db.settings, () => api.get('/settings'))
export const updateProfile = (data) =>
  call(() => Object.assign(db.settings.profile, data), () => api.put('/settings/profile', data))
export const changePassword = (data) =>
  call(() => ({ ok: true }), () => api.put('/settings/password', data))

// Shree-specific settings. Each saves one section and is written to the audit log.
const saveSection = (section, label, data, path) =>
  call(
    () => {
      db.settings[section] = data
      addAudit('Update', `Settings: ${label}`)
      return db.settings[section]
    },
    () => api.put(`/settings/${path}`, data),
  )
export const updatePersona = (data) => saveSection('persona', 'persona', data, 'persona') // { systemPrompt }
export const updateDisclaimer = (data) => saveSection('disclaimer', 'disclaimer', data, 'disclaimer') // { text }
export const updateHelplines = (list) => saveSection('helplines', 'helplines', list, 'helplines') // [{ name, number, region }]
export const updateLimits = (data) => saveSection('limits', 'message limits', data, 'limits')
export const updateFilters = (data) => saveSection('filters', 'content filters', data, 'filters')
