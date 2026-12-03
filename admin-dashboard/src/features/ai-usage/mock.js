import { db, seeds } from '@/lib/mock/db'
import { heaviest } from '@/lib/mock/users'
// Mock only: builds the AI usage & cost response for a market + date range.
// The real backend should return the same shape from GET /ai-usage?market=&range=|from=&to=
const MARKETS = ['india', 'overseas']
const sum = (arr) => arr.reduce((a, b) => a + b, 0)
const avg = (arr) => (arr.length ? sum(arr) / arr.length : 0)
const shift = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)
const RATE = { input: 0.15, cached: 0.0375, output: 0.6 }
const cost = (input, cached, output) => ((input - cached) * RATE.input + cached * RATE.cached + output * RATE.output) / 1e6
const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d

export function buildAIUsage(raw, { market = 'all', range, from, to } = {}) {
  const keys = market === 'all' ? MARKETS : [market]
  const last = raw.daily[raw.daily.length - 1].date
  if (range) {
    to = last
    from = { today: last, '7d': shift(last, -6), '30d': shift(last, -29), month: `${last.slice(0, 8)}01` }[range]
  }
  const merge = (d) => {
    const g = (f) => sum(keys.map((k) => d[k][f]))
    return {
      date: d.date, messages: g('messages'), input: g('input'), cached: g('cached'), output: g('output'), cost: g('cost'),
      p50: avg(keys.map((k) => d[k].p50)), p95: avg(keys.map((k) => d[k].p95)), avgLength: avg(keys.map((k) => d[k].avgLength)),
    }
  }
  const all = raw.daily.map(merge)
  const days = all.filter((d) => (!from || d.date >= from) && (!to || d.date <= to))
  const monthStart = `${last.slice(0, 8)}01`
  const today = all[all.length - 1]
  const rangeCost = sum(days.map((d) => d.cost))
  const rangeMsgs = sum(days.map((d) => d.messages))
  const rangeIn = sum(days.map((d) => d.input))
  const rangeCached = sum(days.map((d) => d.cached))
  const q = (f) => avg(keys.map((k) => raw.quality[k][f]))
  const p95 = avg(days.map((d) => d.p95))
  const share = (k) => `${k === 'india' ? 'India' : 'Overseas'} $${sum(raw.daily.map((d) => d[k].cost) ).toFixed(0)}`

  const purposeRows = raw.purposes.map((p) => {
    const calls = Math.round(rangeMsgs * p.callsPerMsg)
    const input = calls * p.inPerCall
    const cached = Math.round(input * p.cachedFrac)
    const output = calls * p.outPerCall
    return { name: `${p.purpose} · ${p.model}`, calls, input, cached, output, cost: round(cost(input, cached, output), 2) }
  })
  const totalIn = sum(all.map((d) => d.input))
  const totalCached = sum(all.map((d) => d.cached))
  const totalCost = sum(all.map((d) => d.cost))

  return {
    kpis: [
      { title: 'Cost today', value: `$${today.cost.toFixed(2)}`, sub: 'on the last day' },
      { title: 'Cost this month', value: `$${sum(all.filter((d) => d.date >= monthStart).map((d) => d.cost)).toFixed(2)}`, sub: 'month to date' },
      { title: 'Cost in these dates', value: `$${rangeCost.toFixed(2)}`, sub: `${days.length} day${days.length === 1 ? '' : 's'}` },
      // The worst 5% of replies cost about 3x the average (mock; the real backend measures it).
      { title: 'Cost per message', value: rangeMsgs ? `$${(rangeCost / rangeMsgs).toFixed(4)}` : '—', sub: rangeMsgs ? `average · worst 5%: $${((rangeCost / rangeMsgs) * 3.2).toFixed(4)}` : 'average' },
      { title: 'Cache hit rate', value: rangeIn ? `${round((rangeCached / rangeIn) * 100, 1)}%` : '—', sub: 'input read from the cache' },
      { title: 'First reply P50 / P95', value: `${avg(days.map((d) => d.p50)).toFixed(1)} s / ${p95.toFixed(1)} s`, sub: "time to Shree's first word" },
    ],
    allTime: [
      { label: 'Input tokens', value: totalIn.toLocaleString('en-IN') },
      { label: 'Of which cached', value: totalCached.toLocaleString('en-IN') },
      { label: 'Output tokens', value: sum(all.map((d) => d.output)).toLocaleString('en-IN') },
      { label: 'Total AI cost', value: `$${totalCost.toFixed(2)}` },
      { label: 'Average per user', value: `$${(totalCost / raw.totalUsers).toFixed(4)}` },
      { label: 'Accounts since deleted', value: `$${raw.deletedAccountsCost.toFixed(2)}`, hint: 'kept without names, for the books' },
    ],
    tokensPerDay: days.map((d) => ({ date: d.date, uncached: d.input - d.cached, cached: d.cached, output: d.output })),
    costPerDay: days.map((d) => ({ date: d.date, value: round(d.cost, 2) })),
    quality: {
      replies: rangeMsgs, fallbackPct: q('fallbackPct'), errorPct: q('errorPct'), cutoffPct: q('cutoffPct'),
      p95, alarmThreshold: 4, alarmOn: p95 > 4,
    },
    costByPurpose: purposeRows,
    heaviestUsers: raw.heaviestUsers,
    peakHours: raw.peakHours,
    byModel: raw.byModel,
    marketCosts: MARKETS.map(share),
  }
}

// The AI usage screen: the numbers for the chosen market and dates, plus the heaviest users (real users, masked emails).
export function getAIUsage(filters = {}) {
  return { ...buildAIUsage(seeds.aiUsage, filters), heaviestUsers: heaviest(db.users, 20) }
}
