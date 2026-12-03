// Mock only: builds the rows of each CSV report. No chat text and no full emails anywhere.
// The real backend should return the same columns from GET /downloads/:id?market=&from=&to= (as a CSV file).
import { maskEmail } from '@/lib/mock/users'

const MARKETS = ['india', 'overseas']
const sum = (a) => a.reduce((x, y) => x + y, 0)
const r2 = (n) => Math.round(n * 100) / 100
const day = (iso) => iso.slice(0, 10)
const inRange = (iso, { from, to }) => (!from || day(iso) >= from) && (!to || day(iso) <= to)
const marketOk = (m, market) => market === 'all' || String(m).toLowerCase() === market
const keysFor = (market) => (market === 'all' ? MARKETS : [market])
const RATE = { input: 0.15, cached: 0.0375, output: 0.6 } // US dollars per million tokens (mock)

export const lastDataDay = (dashboard) => dashboard.daily[dashboard.daily.length - 1].date

// f = { market, from, to }; src = { dashboard, aiUsage, revenue, buildRevenue, db }
export const BUILDERS = {
  signups: (f, { dashboard }) => dashboard.daily.filter((d) => inRange(d.date, f)).map((d) => ({
    date: d.date,
    signups: sum(keysFor(f.market).map((k) => d[k].signups)),
    active_users: sum(keysFor(f.market).map((k) => d[k].dau)),
    messages: sum(keysFor(f.market).map((k) => d[k].messages)),
  })),

  users: (f, { db }) => db.users.filter((u) => inRange(u.signedUp, f) && marketOk(u.market, f.market)).map((u) => ({
    user: maskEmail(u.email), signed_up: u.signedUp, market: u.market, plan: u.plan, messages: u.messages, status: u.status,
  })),

  retention: (f, { dashboard }) => dashboard.retention.map((w) => ({
    week_starting: w.week, new_users: w.users, day_1_pct: w.day1, day_7_pct: w.day7, day_30_pct: w.day30,
  })),

  quality: (f, { aiUsage }) => {
    const ks = keysFor(f.market)
    const avg = (fn) => sum(ks.map(fn)) / ks.length
    const q = (field) => r2(avg((k) => aiUsage.quality[k][field]))
    return aiUsage.daily.filter((d) => inRange(d.date, f)).map((d) => ({
      date: d.date, messages: sum(ks.map((k) => d[k].messages)),
      reply_p50_seconds: r2(avg((k) => d[k].p50)), reply_p95_seconds: r2(avg((k) => d[k].p95)),
      fallback_pct: q('fallbackPct'), error_pct: q('errorPct'), cutoff_pct: q('cutoffPct'),
    }))
  },

  'ai-cost': (f, { aiUsage }) => {
    const ks = keysFor(f.market)
    return aiUsage.daily.filter((d) => inRange(d.date, f)).flatMap((d) => {
      const messages = sum(ks.map((k) => d[k].messages))
      return aiUsage.purposes.map((p) => {
        const calls = Math.round(messages * p.callsPerMsg), input = calls * p.inPerCall
        const cached = Math.round(input * p.cachedFrac), output = calls * p.outPerCall
        return {
          date: d.date, purpose: p.purpose, model: p.model, calls, input_tokens: input, cached_tokens: cached, output_tokens: output,
          cost_usd: Math.round(((input - cached) * RATE.input + cached * RATE.cached + output * RATE.output) / 1e6 * 1e4) / 1e4,
        }
      })
    })
  },

  // One row per order: price paid (GST included), the GST inside it, the store or Razorpay fee, and what is left.
  payments: (f, { db, revenue }) => {
    const store = (through) => revenue.stores[through.includes('Razorpay') ? 0 : through.includes('Google') ? 2 : 3]
    return db.users.filter((u) => marketOk(u.market, f.market)).flatMap((u) => u.payments
      .filter((p) => p.paid > 0 && inRange(p.when, f))
      .map((p) => {
        const gst = p.paid * revenue.gstPct / (100 + revenue.gstPct), s = store(p.through)
        const fee = (s.onGross ? p.paid : p.paid - gst) * s.feePct / 100
        return {
          order: p.id, date: p.when, market: u.market, plan: p.plan, paid_with: p.through, status: p.status, test: p.test ? 'yes' : 'no',
          gross: p.paid, gst: r2(gst), fee: r2(fee), net: r2(p.paid - gst - fee),
        }
      }))
  },

  profit: (f, { revenue, db, buildRevenue }) => buildRevenue(revenue, db, { market: f.market }).monthRows,

  // No message text, no note, and never who reported it.
  reports: (f, { db }) => db.reportedMessages
    .filter((r) => inRange(r.reportedAt, f) && marketOk(r.market, f.market) && (!f.onlyAssignedTo || r.assignedTo === f.onlyAssignedTo))
    .map(({ id, reason, status, reportedAt, assignedTo, reopened, model, promptFix }) => ({
      id, reported: reportedAt, reason, status, assigned_to: assignedTo ?? '', reopened, model, prompt_fix: promptFix ? 'yes' : 'no',
    })),

  // Deleted accounts plus the data requests people made (mock requests are made up).
  deletions: (f, { db }) => {
    const deleted = db.users.filter((u) => u.status === 'Deleted' && marketOk(u.market, f.market))
      .map((u, i) => ({ request: `del-${i + 1}`, user: maskEmail(u.email), type: 'deletion', requested: u.lastActive ?? u.signedUp, status: 'done' }))
    const asked = [
      { request: 'acc-1', user: maskEmail(db.users[0].email), type: 'access', requested: '2026-11-20T10:00:00Z', status: 'open' },
      { request: 'cor-1', user: maskEmail(db.users[1].email), type: 'correction', requested: '2026-11-22T14:30:00Z', status: 'done' },
    ]
    return [...deleted, ...asked].filter((r) => inRange(r.requested, f))
  },

  consents: (f, { db }) => db.users.filter((u) => inRange(u.termsAt ?? u.signedUp, f) && marketOk(u.market, f.market)).map((u) => ({
    user: maskEmail(u.email), market: u.market, terms_version: u.terms, accepted_at: u.termsAt ?? u.signedUp, age_18_confirmed_at: u.ageConfirmed,
  })),

  audit: (f, { db }) => db.auditLog.filter((e) => inRange(e.at, f)).map((e) => ({
    when: e.at, person: e.who, action: e.action, target: `${e.target.type ?? ''} ${e.target.id ?? ''}`.trim(),
    changes: e.changes.map((c) => `${c.field}: ${c.before} -> ${c.after}`).join('; '), reason: e.reason, ip: e.ip,
  })),
}
