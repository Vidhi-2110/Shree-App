import api, { call, query, USE_MOCK } from '@/lib/api'
import { marketParam, percent, words } from '@/lib/adapt'
import * as mock from '@/features/revenue/mock'

const major = (minor) => (minor == null ? null : minor / 100) // paise -> rupees, cents -> dollars
const STORES = { app_store: 'App Store', google_play: 'Google Play', web: 'Web' }
const PROVIDERS = { app_store: 'Apple', google_play: 'Google Play', razorpay: 'Razorpay' }

// GET /revenue (with GET /other-costs and GET /fx-rates; Revenue: view) in the screen's shape. Amounts are in the
// answer's `currency`: rupees for India and for all markets together, dollars for overseas on its own.
function toRevenue(d, costs, rates) {
  const w = d.waterfall
  const india = d.by_market?.india ?? (d.market === 'india' ? w : null)
  const overseas = d.by_market?.overseas ?? (d.market === 'overseas' ? w : null)
  const row = (label, field, extra = {}) => ({
    label, india: major(india?.[field]), overseas: major(overseas?.[field]), total: major(w[field]), ...extra,
  })
  const rate = w.usd_inr == null ? null : Number(w.usd_inr)
  const sales = [
    row('Buyers paid', 'gross_minor'),
    row('− GST', 'gst_minor'),
    row('− Store and payment fees', 'fees_minor'),
    row('− Refunds', 'refunds_minor'),
    row('= Net revenue', 'net_revenue_minor', { strong: true }),
    row('− AI cost', 'ai_cost_minor'),
    { label: '− Other costs', india: null, overseas: null, total: major(w.other_costs_minor) },
    w.aws_cost_minor == null
      ? { label: '− AWS (not counted until AWS is connected)', india: null, overseas: null, total: 0 }
      : { label: '− AWS', india: null, overseas: null, total: major(w.aws_cost_minor) },
    row('= Profit', 'profit_minor', { strong: true }),
  ]
  const t = d.tiles
  const net = major(w.net_revenue_minor)
  const profit = major(w.profit_minor)
  const amount = (v) => (v == null ? '—' : d.currency === 'USD' ? `$${v.toFixed(2)}` : `₹${Math.round(v).toLocaleString('en-IN')}`)
  const perMarket = (field) => (d.by_market
    ? `India ${amount(major(india[field]))} · Overseas ${overseas[field] == null ? '—' : `$${major(overseas[field]).toFixed(2)}`}`
    : '')
  return {
    month: d.month,
    months: d.monthly.map((m) => m.month),
    currency: d.currency,
    rate,
    noRate: rate == null,
    alerts: [
      ...(rate == null ? [{ id: 'rate', text: `No dollar-to-rupee rate is set for ${d.month}. Rupee figures that depend on dollar amounts are blank until you set one (see "Dollar-to-rupee rates" below).` }] : []),
      ...(d.google_reports_overdue > 0
        ? [{ id: 'google', text: `${d.google_reports_overdue} sales through Google's choice screen have not been reported to Google within 12 hours.` }]
        : []),
    ],
    kpis: [
      { title: 'Paying users', value: String(t.buyers), sub: `${t.new_buyers} new this month` },
      { title: 'Passes sold', value: String(t.passes_sold), sub: 'this month' },
      { title: 'Bought again', value: `${t.buyers ? Math.round((t.repeat_buyers / t.buyers) * 1000) / 10 : 0}%`, sub: 'of the buyers' },
      { title: 'Revenue per paying user', value: amount(major(t.revenue_per_buyer_minor)), sub: 'net revenue ÷ buyers' },
      { title: 'Profit margin', value: t.profit_margin == null ? '—' : `${percent(t.profit_margin)}%`, sub: 'profit ÷ net revenue', negative: profit < 0 },
      { title: 'Net revenue', value: amount(net), sub: perMarket('net_revenue_minor') },
      { title: 'Profit', value: amount(profit), sub: perMarket('profit_minor'), negative: profit < 0 },
      { title: 'Free → paid', value: `${percent(t.free_to_paid_conversion) ?? 0}%`, sub: `of ${t.signups} sign-ups this month` },
    ],
    sales,
    salesNote: rate == null
      ? 'No rate set for this month, so dollar amounts are not converted.'
      : `Dollars converted at ₹${rate.toFixed(4)} (the rate for ${w.fx_month}). GST is included in Indian prices.`,
    monthRows: d.monthly.map((m) => ({
      month: m.month, netRevenue: major(m.net_revenue_minor), costs: major(m.total_cost_minor), profit: major(m.profit_minor),
    })),
    byStore: d.by_provider.map((p) => ({
      through: `${STORES[p.store] ?? words(p.store)} · ${PROVIDERS[p.provider] ?? words(p.provider)}`, currency: p.currency,
      passes: p.passes_sold, buyersPaid: major(p.gross_minor), fees: major(p.fees_minor),
      refunds: major(p.refunds_minor), netRevenue: major(p.net_revenue_minor),
    })),
    storeNote: "Apple and Google Play keep 15% before GST; Razorpay's own fee applies on web sales, plus Google's 11% on sales through Google's choice screen. Refunds count in the month they happen. Test purchases never count.",
    byPlan: d.by_plan.map((p) => ({
      plan: p.name, currency: p.currency, passes: p.passes_sold, netRevenue: major(p.net_revenue_minor),
      aiCost: major(p.ai_cost_minor), aiCostUsd: Number(p.ai_cost_usd), margin: percent(p.margin),
    })),
    otherCosts: costs.items.map((c) => ({
      id: c.id, month: c.month, name: c.name, category: c.category, amount: c.amount_paise / 100, by: c.created_by ?? '—',
    })),
    rates: rates.items.map((r) => ({ month: r.month, rate: Number(r.usd_inr), source: r.source, by: r.updated_by ?? '—' })),
  }
}

// filters = { month: 'YYYY-MM' (left out: this month), market: 'all' | 'india' | 'overseas' }
export async function getRevenue(filters = {}) {
  if (USE_MOCK) return call(() => mock.getRevenue(filters))
  const revenue = await call(null, () => api.get('/revenue', { params: query({ market: marketParam(filters.market), month: filters.month }) }))
  const [costs, rates] = await Promise.all([
    call(null, () => api.get('/other-costs', { params: { month: revenue.month } })),
    call(null, () => api.get('/fx-rates')),
  ])
  return toRevenue(revenue, costs, rates)
}

// Costs that are not AI or AWS (people, marketing, tools, other), in rupees. data = { month, name, category, amount }
export const addCost = (data) => call(() => mock.addCost(data), () => api.post('/other-costs', {
  month: data.month, name: data.name.trim(), category: data.category, amount_paise: Math.round(Number(data.amount) * 100),
}))
export const deleteCost = (id) => call(() => mock.deleteCost(id), () => api.delete(`/other-costs/${id}`))
// One dollar-to-rupee rate a month, with where it came from. data = { month, rate, source }
export const setRate = (data) => call(() => mock.setRate(data), () => api.put(`/fx-rates/${data.month}`, {
  usd_inr: Number(data.rate).toFixed(4), source: data.source.trim(),
}))
