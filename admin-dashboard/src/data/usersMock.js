// Mock only: user list and detail, metadata only (no chat content). Emails are never returned in full.
// The real backend should return the same shapes from GET /users and GET /users/:id.
const NOW = Date.parse('2026-11-30T18:00:00Z')
const DAY = 864e5

export const maskEmail = (e) => `${e.slice(0, 2)}***@${e.split('@')[1]}`

export function activityGroup(u) {
  if (u.messages < 3 || !u.lastActive) return 'never started'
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

// AI use and cost to us: chat vs memory work, for today / 7 days / 30 days / all time, plus a daily cost series.
function aiUse(u) {
  const days = perDay(u)
  const per = u.messages ? u.costAll / u.messages : 0
  const inPer = u.messages ? u.inputTokens / u.messages : 0
  const outPer = u.messages ? u.outputTokens / u.messages : 0
  const rows = (from) => {
    let m = 0
    for (const [d, c] of days) if (d >= from) m += c
    const mk = (purpose, calls, share) => ({
      purpose, calls, input: Math.round(m * inPer * share), output: Math.round(m * outPer * share),
      cost: Math.round(m * per * share * 1e4) / 1e4,
    })
    const chat = mk('chat', m, 0.95), memory = mk('memory', m ? Math.ceil(m / 5) : 0, 0.05)
    const total = { purpose: 'total', calls: chat.calls + memory.calls, input: chat.input + memory.input, output: chat.output + memory.output, cost: Math.round((chat.cost + memory.cost) * 1e4) / 1e4 }
    return [chat, memory, total]
  }
  return {
    daily: Array.from({ length: 90 }, (_, i) => { const d = TODAY - 89 + i; return { date: iso(d), value: Math.round((days.get(d) ?? 0) * per * 1e4) / 1e4 } }),
    periods: { today: rows(TODAY), week: rows(TODAY - 6), month: rows(TODAY - 29), all: rows(-Infinity) },
  }
}

const SORTS = { lastActive: 'lastActive', signedUp: 'signedUp', messages: 'messages', cost30d: 'cost30d', costAll: 'costAll' }

// filters: q (exact id or exact email), group, status, gender, plan, market, from, to, sort
export function listUsers(users, f = {}) {
  const q = (f.q ?? '').trim().toLowerCase()
  const sort = SORTS[f.sort] ?? 'lastActive'
  return users
    .filter((u) => (
      (!q || u.id.toLowerCase() === q || u.email.toLowerCase() === q)
      && (!f.group || activityGroup(u) === f.group)
      && (!f.status || u.status === f.status)
      && (!f.gender || u.gender === f.gender)
      && (!f.plan || u.plan === f.plan)
      && (!f.market || f.market === 'all' || u.market.toLowerCase() === f.market)
      && (!f.from || u.signedUp.slice(0, 10) >= f.from)
      && (!f.to || u.signedUp.slice(0, 10) <= f.to)
    ))
    .sort((a, b) => {
      const x = sort === 'cost30d' ? cost30(a) : a[sort], y = sort === 'cost30d' ? cost30(b) : b[sort]
      return y == null ? -1 : x == null ? 1 : x < y ? 1 : x > y ? -1 : 0
    })
    .map((u) => ({
      id: u.id, email: maskEmail(u.email), signedUp: u.signedUp, lastActive: u.lastActive, activity: activityGroup(u),
      plan: u.plan, messages: u.messages, inputTokens: u.inputTokens, outputTokens: u.outputTokens,
      cost30d: cost30(u), costAll: u.costAll, status: u.status,
    }))
}

export function userDetail(users, id) {
  const u = users.find((x) => x.id === id)
  if (!u) throw new Error('User not found')
  const { email, aiUse: _raw, ...rest } = u // eslint-disable-line no-unused-vars
  const paid = u.payments.filter((p) => p.status === 'paid')
  return {
    ...rest,
    email: maskEmail(email),
    activity: activityGroup(u),
    purchases: u.payments.length,
    paidTotal: paid.reduce((a, p) => a + p.paid, 0),
    perMessage: u.messages ? Math.round((u.costAll / u.messages) * 1e4) / 1e4 : 0,
    cost30d: cost30(u),
    ai: aiUse(u),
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
