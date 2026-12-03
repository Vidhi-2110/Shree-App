import { db, seeds } from '@/lib/mock/db'
import { addAudit, diff } from '@/lib/mock/audit'
// Mock only: builds the AWS cost response for an environment + month (all amounts in US dollars).
// The real backend should return the same shape from GET /aws-cost?env=production|staging&month=YYYY-MM
// (data comes from AWS Cost Explorer once a day; AWS reports a day late).
const sum = (a) => a.reduce((x, y) => x + y, 0)
const r2 = (n) => Math.round(n * 100) / 100
const prevMonth = (m) => {
  const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 2, 1))
  return d.toISOString().slice(0, 7)
}
const dayLabel = (m, d) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export function buildAWSCost(raw, db, { env = 'production', month } = {}) {
  const months = Object.keys(raw.months).sort()
  month = month || months[months.length - 1]
  const cur = raw.months[month]
  const days = cur[env]
  const names = raw.services.map((s) => s.name)

  const daily = days.map((row, i) => {
    const o = { day: i + 1, date: dayLabel(month, i + 1) }
    names.forEach((n, k) => { o[n] = row[k] })
    o.total = r2(sum(row))
    return o
  })
  const perService = names.map((_, k) => sum(days.map((r) => r[k])))
  const mtd = sum(perService)
  const forecast = (mtd / cur.lastDay) * cur.daysInMonth

  const prevKey = prevMonth(month)
  const prev = raw.months[prevKey]?.[env]
  const prevService = prev ? names.map((_, k) => sum(prev.map((r) => r[k]))) : null

  const budget = db.awsBudgets[env]
  const forecastPct = (forecast / budget.monthly) * 100
  const active = raw.activeUsers[month]
  const ai = env === 'production' ? raw.aiCost[month] : 0
  const yesterday = daily[daily.length - 1]

  return {
    env, month, months, connected: raw.connected,
    dataThrough: dayLabel(month, cur.lastDay),
    services: names,
    kpis: [
      { title: 'Month to date', value: `$${r2(mtd).toLocaleString('en-IN')}`, sub: month },
      { title: 'Forecast', value: `$${r2(forecast).toLocaleString('en-IN')}`, sub: 'the whole month at this pace' },
      { title: 'Yesterday', value: `$${yesterday.total.toFixed(2)}`, sub: yesterday.date },
      { title: 'Budget used', value: `${r2(forecastPct)}%`, sub: `forecast of $${budget.monthly.toLocaleString('en-IN')} · alert at ${budget.alertPct}%` },
      { title: 'AWS per active user', value: `$${(mtd / active).toFixed(4)}`, sub: 'this month' },
      { title: 'AWS + AI per active user', value: `$${((mtd + ai) / active).toFixed(4)}`, sub: 'what one active user costs' },
    ],
    daily,
    byService: raw.services.map((s, k) => {
      const pace = (perService[k] / cur.lastDay) * cur.daysInMonth
      return {
        service: s.name, runs: s.runs, mtd: r2(perService[k]),
        lastMonth: prevService ? r2(prevService[k]) : null,
        change: prevService ? r2((pace / prevService[k] - 1) * 100) : null,
        share: r2((perService[k] / mtd) * 100),
      }
    }),
    budget: {
      monthly: budget.monthly, alertPct: budget.alertPct, alertAt: r2((budget.monthly * budget.alertPct) / 100),
      forecast: r2(forecast), forecastPct: r2(forecastPct), over: forecastPct >= budget.alertPct,
    },
  }
}

// filters = { env: 'production' | 'staging', month: 'YYYY-MM' }
export function getAWSCost(filters = {}) {
  return buildAWSCost(seeds.awsCost, db, filters)
}

// Settings: change (the server checks too). data = { monthly, alertPct, reason }
export function updateAWSBudget(env, data) {
  const was = db.awsBudgets[env]
  db.awsBudgets[env] = { monthly: Number(data.monthly), alertPct: Number(data.alertPct) }
  addAudit('setting.change', { type: 'setting', id: 'aws_budget' }, { changes: diff(was, db.awsBudgets[env]), reason: data.reason })
}
