import api, { call, query, USE_MOCK } from '@/lib/api'
import { count, istMonth, marketParam, money, percent, rangeParams, usd, words } from '@/lib/adapt'
import { getDashboard as mockDashboard } from '@/features/dashboard/mock'

const MARKETS = { india: 'India', overseas: 'Overseas' }
const GROUPS = [
  ['active', 'Active', '≤ 7 days'], ['cooling', 'Cooling', '8–30 days'], ['inactive', 'Inactive', '31–90 days'],
  ['dormant', 'Dormant', '90+ days'], ['never_started', 'Never started', 'under 3 messages'],
]
const week = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
// Counts as shares of their total, for the screen's percentage bars.
const shares = (counts, label = words) => {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  return Object.entries(counts).map(([k, v]) => ({ label: label(k), value: total ? Math.round((v / total) * 1000) / 10 : 0 }))
}

// GET /dashboard (Dashboard: view) in the screen's shape. `revenue` is this month's revenue answer, or null without
// Revenue: view (the profit tile then stays hidden).
function toDashboard(d, revenue) {
  const k = d.kpis
  const split = (field) => (d.by_market
    ? Object.entries(MARKETS).map(([m, label]) => `${label} ${count(d.by_market[m][field])}`).join(' · ')
    : '')
  const profit = revenue?.waterfall
  return {
    asOf: d.range_to,
    from: d.range_from,
    to: d.range_to,
    kpis: [
      { title: 'Total users', value: count(k.total_users), sub: split('total_users') },
      { title: 'New sign-ups', value: count(k.signups_in_range), sub: 'in these dates' },
      { title: 'Daily active users', value: count(k.daily_active_users), sub: 'today' },
      { title: 'Monthly active users', value: count(k.monthly_active_users), sub: split('monthly_active_users') || 'last 30 days' },
      { title: 'Messages today', value: count(k.messages_today), sub: 'today' },
      { title: 'Messages per active user', value: k.messages_per_active_user?.toFixed(1) ?? '—', sub: 'today' },
      { title: 'Avg session', value: k.avg_session_minutes == null ? '—' : `${k.avg_session_minutes.toFixed(1)} min`, sub: 'in these dates' },
      { title: 'AI cost today', value: usd(k.ai_cost_today_usd), sub: 'today' },
      { title: 'AI cost per active user', value: usd(k.ai_cost_per_active_user_usd, 4), sub: 'today' },
      { title: 'Passes running', value: count(k.live_passes), sub: `${count(k.passes_sold_in_range)} sold in these dates` },
      profit
        ? {
            title: 'Profit this month', value: money(profit.profit_minor, profit.currency),
            sub: revenue.tiles.profit_margin == null ? '' : `margin ${percent(revenue.tiles.profit_margin)}%`,
            negative: profit.profit_minor < 0,
          }
        : { title: 'Profit this month', value: '—', sub: '' },
    ],
    charts: {
      dau: d.daily.map((x) => ({ date: x.date, value: x.active_users })),
      messages: d.daily.map((x) => ({ date: x.date, value: x.messages })),
      signups: d.daily.map((x) => ({ date: x.date, value: x.signups })),
      aiCost: d.daily.map((x) => ({ date: x.date, value: Math.round(Number(x.ai_cost_usd) * 100) / 100 })),
    },
    lastMessage: GROUPS.map(([group, label, hint]) => ({ group, label, hint, value: d.activity_groups[group] ?? 0 })),
    retention: d.retention.map((r) => ({
      week: week(r.signup_week), users: r.users, day1: percent(r.day_1), day7: percent(r.day_7), day30: percent(r.day_30),
    })),
    splits: {
      Gender: shares(d.splits.gender),
      'Reply language': Object.entries(d.splits.reply_language).map(([k, v]) => ({ label: words(k), value: percent(v) })),
      Market: shares(d.splits.market, (m) => MARKETS[m] ?? words(m)),
    },
  }
}

// filters = { market: 'all' | 'india' | 'overseas', range: 'today' | '7d' | '30d', or from / to as YYYY-MM-DD };
// withRevenue: the person may see Revenue, so the profit tile is filled in.
export async function getDashboard(filters = {}, withRevenue = false) {
  if (USE_MOCK) return call(() => mockDashboard(filters))
  const market = marketParam(filters.market)
  const [dashboard, revenue] = await Promise.all([
    call(null, () => api.get('/dashboard', { params: query({ market, ...rangeParams(filters) }) })),
    // The profit tile comes from the revenue screen. Left empty if it can't be read, so the rest still shows.
    withRevenue ? call(null, () => api.get('/revenue', { params: { market, month: istMonth() } })).catch(() => null) : null,
  ])
  return toDashboard(dashboard, revenue)
}
