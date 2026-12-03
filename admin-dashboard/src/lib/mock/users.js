// Mock only: user list and detail, metadata only (no chat content). Emails are never returned in full.
// features/users/api.js turns the server's answers into these same shapes.
import { inr } from '@/lib/format'

const NOW = Date.parse('2026-11-30T18:00:00Z')
const DAY = 864e5

export const maskEmail = (e) => `${e.slice(0, 2)}***@${e.split('@')[1]}`

export function activityGroup(u) {
  if (u.messages < 3 || !u.lastActive) return 'never_started'
  const days = (NOW - Date.parse(u.lastActive)) / DAY
  return days <= 7 ? 'active' : days <= 30 ? 'cooling' : days <= 90 ? 'inactive' : 'dormant'
}

const hash = (str) => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const TODAY = Math.floor(NOW / DAY)
const iso = (day) => new Date(day * DAY).toISOString().slice(0, 10)

// Messages per day (made up but stable): spread over signed-up..last-active, total = u.messages.
function perDay(u) {
  if (!u.messages || !u.lastActive) return new Map()
  const start = Math.floor(Date.parse(u.signedUp) / DAY), end = Math.floor(Date.parse(u.lastActive) / DAY)
  const n = Math.max(1, end - start + 1)
  const w = Array.from({ length: n }, (_, i) => 1 + (hash(u.id + i) % 5))
  const sum = w.reduce((a, b) => a + b, 0)
  const out = w.map((x) => Math.floor((x / sum) * u.messages))
  let left = u.messages - out.reduce((a, b) => a + b, 0)
  for (let i = n - 1; left > 0; i = (i - 1 + n) % n, left--) out[i]++
  return new Map(out.map((m, i) => [start + i, m]))
}

const cost30 = (u) => {
  const per = u.messages ? u.costAll / u.messages : 0
  let m = 0
  for (const [d, c] of perDay(u)) if (d > TODAY - 30) m += c
  return Math.round(m * per * 1e4) / 1e4
}

// AI use and cost to us for one period (today | 7d | 30d | all): chat, memory and total rows, plus cost per day.
export function usage(u, period) {
  const days = perDay(u)
  const per = u.messages ? u.costAll / u.messages : 0
  const inPer = u.messages ? u.inputTokens / u.messages : 0
  const outPer = u.messages ? u.outputTokens / u.messages : 0
  const from = { today: TODAY, '7d': TODAY - 6, '30d': TODAY - 29 }[period] ?? -Infinity
  let m = 0
  for (const [d, c] of days) if (d >= from) m += c
  const mk = (purpose, calls, share) => ({
    purpose, calls, input: Math.round(m * inPer * share), cached: Math.round(m * inPer * share * u.cacheHitRate / 100),
    output: Math.round(m * outPer * share), cost: Math.round(m * per * share * 1e4) / 1e4,
  })
  const chat = mk('chat', m, 0.95), memory = mk('memory', m ? Math.ceil(m / 5) : 0, 0.05)
  const total = { purpose: 'total', ...Object.fromEntries(['calls', 'input', 'cached', 'output'].map((k) => [k, chat[k] + memory[k]])), cost: Math.round((chat.cost + memory.cost) * 1e4) / 1e4 }
  const first = Number.isFinite(from) ? from : Math.min(TODAY, ...days.keys())
  return {
    rows: [chat, memory, total],
    daily: Array.from({ length: TODAY - first + 1 }, (_, i) => ({ date: iso(first + i), value: Math.round((days.get(first + i) ?? 0) * per * 1e4) / 1e4 })),
  }
}

const SORTS = { last_active_at: 'lastActive', signed_up_at: 'signedUp', messages: 'messages', cost_30d: 'cost30d', cost_all_time: 'costAll' }
const planCode = (plans, name) => plans.find((p) => p.name === name)?.code ?? 'free'

// filters: q (exact id or exact email), group, status, gender, plan (a code), market, from, to, sort, order.
// Deleted accounts are gone, as on the server.
export function listUsers(users, plans, f = {}) {
  const q = (f.q ?? '').trim().toLowerCase()
  const sort = SORTS[f.sort] ?? 'lastActive'
  const dir = f.order === 'asc' ? -1 : 1
  const items = users
    .filter((u) => (
      u.status !== 'Deleted'
      && (!q || u.id.toLowerCase() === q || u.email.toLowerCase() === q)
      && (!f.group || activityGroup(u) === f.group)
      && (!f.status || u.status.toLowerCase() === f.status)
      && (!f.gender || u.gender === f.gender)
      && (!f.plan || planCode(plans, u.plan) === f.plan)
      && (!f.market || f.market === 'all' || u.market.toLowerCase() === f.market)
      && (!f.from || u.signedUp.slice(0, 10) >= f.from)
      && (!f.to || u.signedUp.slice(0, 10) <= f.to)
    ))
    .sort((a, b) => {
      const x = sort === 'cost30d' ? cost30(a) : a[sort], y = sort === 'cost30d' ? cost30(b) : b[sort]
      return y == null ? -1 : x == null ? 1 : x < y ? dir : x > y ? -dir : 0
    })
    .map((u) => ({
      id: u.id, email: maskEmail(u.email), signedUp: u.signedUp, lastActive: u.lastActive, activity: activityGroup(u),
      plan: u.plan, messages: u.messages, inputTokens: u.inputTokens, outputTokens: u.outputTokens,
      cost30d: cost30(u), costAll: u.costAll, status: u.status.toLowerCase(),
    }))
  return { items, nextCursor: null, total: items.length }
}

export function userDetail(users, id) {
  const u = users.find((x) => x.id === id && x.status !== 'Deleted')
  if (!u) throw Object.assign(new Error('No user with this ID.'), { status: 404 })
  const live = u.plan !== 'Free'
  return {
    id: u.id, email: maskEmail(u.email), name: u.name, gender: u.gender, signedUp: u.signedUp, setUp: u.setUp,
    market: u.market.toLowerCase(), country: u.phoneCountry.slice(0, 2), cameBack: u.cameBack, status: u.status.toLowerCase(),
    terms: u.terms, privacy: u.terms, termsAt: u.termsAt, ageConfirmed: u.ageConfirmed,
    messages: u.messages, lastActive: u.lastActive, activity: activityGroup(u), reports: u.reports, phones: u.phones,
    passLive: live, plan: u.plan, passSource: live ? (u.payments.find((p) => p.plan === u.plan)?.through === 'Complimentary' ? 'complimentary' : 'purchase') : null,
    passUntil: live ? u.planUntil : null,
    purchases: u.payments.filter((p) => p.through !== 'Complimentary').length,
    paid: inr(u.payments.filter((p) => p.status === 'paid').reduce((a, p) => a + p.paid, 0)),
    messagesUsed: live ? u.messagesLimit - u.messagesLeft : null, messageLimit: live ? u.messagesLimit : null,
    cost30d: cost30(u), costAll: u.costAll,
    perMessage: u.messages ? Math.round((u.costAll / u.messages) * 1e4) / 1e4 : null, cacheHitRate: u.cacheHitRate,
  }
}

// The users who cost the most, for fair use and plan design. Masked emails only; tokens and cost for 30 days and all time.
export function heaviest(users, n = 20) {
  return users.filter((u) => u.messages > 0).map((u) => {
    let m30 = 0
    for (const [d, c] of perDay(u)) if (d > TODAY - 30) m30 += c
    const share = m30 / u.messages
    return {
      id: u.id, user: maskEmail(u.email), plan: u.plan,
      input30: Math.round(u.inputTokens * share), output30: Math.round(u.outputTokens * share), cost30d: cost30(u),
      inputAll: u.inputTokens, outputAll: u.outputTokens, costAll: u.costAll,
    }
  }).sort((a, b) => b.costAll - a.costAll).slice(0, n)
}
