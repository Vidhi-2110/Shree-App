// The only file that knows where data comes from.
// Mock mode (default): serves the JSON files in src/data/mock, with changes kept in memory.
// Real mode (VITE_USE_MOCK=false): calls the backend through the axios instance.
// Pages only call these functions, so switching to the real API never touches a page.
import api from './api.js'
import { REPORTS } from '../config/reports.js'
import { toCsv, saveFile } from '../utils/file.js'

import dashboard from '../data/mock/dashboard.json'
import aiUsage from '../data/mock/ai-usage.json'
import aiCost from '../data/mock/ai-cost.json'
import revenue from '../data/mock/revenue.json'
import reportedMessages from '../data/mock/reported-messages.json'
import plans from '../data/mock/plans.json'
import team from '../data/mock/team.json'
import downloads from '../data/mock/downloads.json'
import auditLog from '../data/mock/audit-log.json'
import settings from '../data/mock/settings.json'
import apiKeys from '../data/mock/api-keys.json'
import auth from '../data/mock/auth.json'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const clone = (x) => structuredClone(x)
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const nextId = (list) => Math.max(0, ...list.map((i) => i.id)) + 1

// In-memory copies so create/edit/delete work in mock mode
const db = {
  reportedMessages: clone(reportedMessages),
  plans: clone(plans),
  team: clone(team),
  downloads: clone(downloads),
  auditLog: clone(auditLog),
  settings: clone(settings),
  apiKeys: clone(apiKeys),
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
      // Mock only: an email starting with "manager" or "viewer" signs in with that role, anything else is admin.
      const role = ['manager', 'viewer'].find((r) => email.toLowerCase().startsWith(r)) ?? auth.user.role
      return { ...auth, user: { ...auth.user, email, role } }
    },
    () => api.post('/auth/login', { email, password }), // -> { token, user: { name, email, role } }
  )

// ---- Read-only modules ----
export const getDashboard = () => call(() => dashboard, () => api.get('/dashboard'))
export const getAIUsage = () => call(() => aiUsage, () => api.get('/ai-usage'))
export const getAICost = () => call(() => aiCost, () => api.get('/ai-cost'))
export const getRevenue = () => call(() => revenue, () => api.get('/revenue'))

// ---- Reported messages ----
export const getReportedMessages = () => call(() => db.reportedMessages, () => api.get('/reported-messages'))
// status: 'Resolved' | 'Dismissed'
export const updateMessageStatus = (id, status) =>
  call(
    () => {
      const m = db.reportedMessages.find((x) => x.id === id)
      m.status = status
      return m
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
      return plan
    },
    () => api.post('/plans', data),
  )
export const updatePlan = (id, data) =>
  call(
    () => {
      const plan = db.plans.find((p) => p.id === id)
      Object.assign(plan, data)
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
      return member
    },
    () => api.post('/team/invite', { email, role }),
  )
export const updateMemberRole = (id, role) =>
  call(
    () => {
      const m = db.team.find((x) => x.id === id)
      m.role = role
      return m
    },
    () => api.patch(`/team/${id}`, { role }),
  )
export const removeMember = (id) =>
  call(
    () => {
      db.team = db.team.filter((m) => m.id !== id)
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
    revenue,
    'ai-usage': aiUsage.trend,
    'ai-cost': aiCost.daily,
    'audit-log': db.auditLog,
  }[entry.report]
  saveFile(`${entry.report}.csv`, toCsv(rows ?? []))
}

// ---- Settings ----
export const getSettings = () => call(() => db.settings, () => api.get('/settings'))
export const updateProfile = (data) =>
  call(() => Object.assign(db.settings.profile, data), () => api.put('/settings/profile', data))
export const changePassword = (data) =>
  call(() => ({ ok: true }), () => api.put('/settings/password', data))
export const updateConfig = (data) =>
  call(() => Object.assign(db.settings.config, data), () => api.put('/settings/config', data))
export const updateNotifications = (data) =>
  call(() => Object.assign(db.settings.notifications, data), () => api.put('/settings/notifications', data))

export const getApiKeys = () => call(() => db.apiKeys, () => api.get('/settings/api-keys'))
// Returns the key with its full `secret` once; only the prefix is kept afterwards.
export const createApiKey = ({ name }) =>
  call(
    () => {
      const secret = `sk_live_${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`
      const key = { id: nextId(db.apiKeys), name, prefix: secret.slice(0, 12), created: new Date().toISOString(), lastUsed: null }
      db.apiKeys.push(key)
      return { ...key, secret }
    },
    () => api.post('/settings/api-keys', { name }),
  )
export const revokeApiKey = (id) =>
  call(
    () => {
      db.apiKeys = db.apiKeys.filter((k) => k.id !== id)
      return { ok: true }
    },
    () => api.delete(`/settings/api-keys/${id}`),
  )
