import api, { call, query, USE_MOCK } from '@/lib/api'
import { percent } from '@/lib/adapt'
import * as mock from '@/features/aws-cost/mock'

const r2 = (n) => Math.round(n * 100) / 100
const dollars = (s) => (s == null ? '—' : `$${Number(s).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
const dayLabel = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// GET /aws-cost (Revenue: view) in the screen's shape. Until AWS is connected the server sends sample figures
// (`sample: true`) in the real shape; the budget is the real `aws_budget` setting.
function toAwsCost(d) {
  const t = d.tiles
  const monthly = Number(d.budget.monthly_usd)
  const alertPct = d.budget.alert_percent
  const forecast = t.forecast_usd == null ? 0 : Number(t.forecast_usd)
  const forecastPct = r2(t.budget_used * 100)
  const yesterday = d.daily[d.daily.length - 1]
  return {
    env: d.environment,
    month: d.month,
    months: [...d.months].reverse(), // oldest first, like the month pickers elsewhere
    connected: !d.sample,
    dataThrough: d.data_through ? dayLabel(d.data_through) : 'no days yet',
    services: d.by_service.map((s) => s.service),
    kpis: [
      { title: 'Month to date', value: dollars(t.month_to_date_usd), sub: d.month },
      { title: 'Forecast', value: dollars(t.forecast_usd), sub: 'the whole month at this pace' },
      { title: 'Yesterday', value: dollars(t.yesterday_usd), sub: yesterday ? dayLabel(yesterday.date) : '' },
      { title: 'Budget used', value: `${forecastPct}%`, sub: `forecast of ${dollars(monthly)} · alert at ${alertPct}%` },
      { title: 'AWS per active user', value: t.per_active_user_usd == null ? '—' : `$${t.per_active_user_usd}`, sub: 'this month' },
      { title: 'AWS + AI per active user', value: t.aws_plus_ai_per_active_user_usd == null ? '—' : `$${t.aws_plus_ai_per_active_user_usd}`, sub: 'what one active user costs' },
    ],
    daily: d.daily.map((day, i) => ({
      day: i + 1, date: dayLabel(day.date), total: Number(day.total_usd),
      ...Object.fromEntries(day.services.map((s) => [s.service, Number(s.usd)])),
    })),
    byService: d.by_service.map((s) => ({
      service: s.service, runs: s.runs, mtd: Number(s.month_to_date_usd), lastMonth: Number(s.last_month_usd),
      change: percent(s.change), share: percent(s.share),
    })),
    budget: {
      monthly, alertPct, alertAt: r2((monthly * alertPct) / 100),
      forecast, forecastPct, over: forecastPct >= alertPct,
    },
  }
}

// filters = { env: 'production' | 'staging', month: 'YYYY-MM' (left out: this month) }
export const getAWSCost = (filters = {}) => call(() => mock.getAWSCost(filters),
  () => api.get('/aws-cost', { params: query({ environment: filters.env, month: filters.month }) }), toAwsCost)

// Settings: change. The budget is the `aws_budget` setting: one monthly budget per environment (whole dollars) and one
// alert level for both. data = { monthly, alertPct, reason }
export async function updateAWSBudget(env, data) {
  if (USE_MOCK) return call(() => mock.updateAWSBudget(env, data))
  const settings = await call(null, () => api.get('/settings'))
  const current = settings.items.find((s) => s.key === 'aws_budget').value
  const value = { ...current, [`${env}_usd`]: Number(data.monthly), alert_percent: Number(data.alertPct) }
  return call(null, () => api.patch('/settings/aws_budget', { value, reason: data.reason.trim() }))
}
