// Mock only: builds the dashboard response from the raw JSON for a market + date range.
// The real backend should return the same shape from GET /dashboard?market=&from=&to=
import { inr, num } from '@/lib/format'
import { db, seeds } from '@/lib/mock/db'
import { passStatus } from '@/lib/mock/passes'
import { activityGroup } from '@/lib/mock/users'

const MARKETS = ['india', 'overseas']
const sum = (arr) => arr.reduce((a, b) => a + b, 0)
const usd = (n, d = 4) => `$${n.toFixed(d)}`

const shift = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)

// range: 'today' | '7d' | '30d' | 'month' (counted back from the newest day), or send from/to instead
export function buildDashboard(raw, { market = 'all', range, from, to } = {}) {
  const keys = market === 'all' ? MARKETS : [market]
  const last = raw.daily[raw.daily.length - 1].date
  if (range) {
    to = last
    from = { today: last, '7d': shift(last, -6), '30d': shift(last, -29), month: `${last.slice(0, 8)}01` }[range]
  }
  const days = raw.daily
    .filter((d) => (!from || d.date >= from) && (!to || d.date <= to))
    .map((d) => ({
      date: d.date,
      dau: sum(keys.map((k) => d[k].dau)),
      messages: sum(keys.map((k) => d[k].messages)),
      signups: sum(keys.map((k) => d[k].signups)),
      aiCost: sum(keys.map((k) => d[k].aiCost)),
    }))
  const today = days[days.length - 1] ?? { dau: 0, messages: 0, signups: 0, aiCost: 0 }
  const t = (f) => sum(keys.map((k) => raw.totals[k][f]))
  const profit = t('revenue') - t('awsCost')
  const split = (f) => MARKETS.map((k) => `${k === 'india' ? 'India' : 'Overseas'} ${num(raw.totals[k][f])}`).join(' · ')

  const total = t('users')
  const marketSplit = MARKETS.map((k) => ({
    label: k === 'india' ? 'India' : 'Overseas',
    value: Math.round((raw.totals[k].users / (raw.totals.india.users + raw.totals.overseas.users)) * 1000) / 10,
  }))

  return {
    asOf: last,
    from, to, // the dates the tiles and charts cover
    kpis: [
      { title: 'Total users', value: num(total), sub: split('users') },
      { title: 'New sign-ups', value: num(sum(days.map((d) => d.signups))), sub: 'in these dates' },
      { title: 'Daily active users', value: num(today.dau), sub: 'on the last day' },
      { title: 'Monthly active users', value: num(t('mau')), sub: split('mau') },
      { title: 'Messages today', value: num(today.messages), sub: 'on the last day' },
      { title: 'Messages per active user', value: today.dau ? (today.messages / today.dau).toFixed(1) : '—', sub: 'today' },
      { title: 'Avg session', value: `${(sum(keys.map((k) => raw.totals[k].avgSession)) / keys.length).toFixed(1)} min`, sub: 'in these dates' },
      { title: 'AI cost today', value: usd(today.aiCost, 2), sub: 'on the last day' },
      { title: 'AI cost per active user', value: today.dau ? usd(today.aiCost / today.dau) : '—', sub: 'today' },
      { title: 'Passes running', value: '—', sub: '' }, // filled in from the passes by the caller
      { title: 'Profit this month', value: inr(profit), sub: `margin ${t('revenue') ? Math.round((profit / t('revenue')) * 1000) / 10 : 0}%`, negative: profit < 0 },
    ],
    charts: {
      dau: days.map((d) => ({ date: d.date, value: d.dau })),
      messages: days.map((d) => ({ date: d.date, value: d.messages })),
      signups: days.map((d) => ({ date: d.date, value: d.signups })),
      aiCost: days.map((d) => ({ date: d.date, value: Math.round(d.aiCost * 100) / 100 })),
    },
    lastMessage: raw.lastMessage,
    retention: raw.retention,
    splits: { ...raw.splits, Market: marketSplit },
  }
}

// Passes running now (live) and passes sold in these dates; users by their last message, as of now. Both follow the market.
export function getDashboard(filters = {}) {
  const d = buildDashboard(seeds.dashboard, filters)
  const users = db.users.filter((u) => !filters.market || filters.market === 'all' || u.market.toLowerCase() === filters.market)
  const payments = users.flatMap((u) => u.payments)
  const sold = payments.filter((p) => p.paid > 0 && p.status !== 'refunded' && p.when.slice(0, 10) >= d.from && p.when.slice(0, 10) <= d.to).length
  const running = payments.filter((p) => passStatus(p) === 'live').length
  d.kpis = d.kpis.map((k) => (k.title === 'Passes running' ? { ...k, value: String(running), sub: `${sold} sold in these dates` } : k))
  const groups = [['active', 'Active', '≤ 7 days'], ['cooling', 'Cooling', '8–30 days'], ['inactive', 'Inactive', '31–90 days'], ['dormant', 'Dormant', '90+ days'], ['never_started', 'Never started', 'under 3 messages']]
  d.lastMessage = groups.map(([group, label, hint]) => ({ group, label, hint, value: users.filter((u) => activityGroup(u) === group).length }))
  return d
}
