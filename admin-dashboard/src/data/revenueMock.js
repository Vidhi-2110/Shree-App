// Mock only: builds the Revenue & profit response for a month + market.
// The real backend should return the same shape from GET /revenue?month=YYYY-MM&market=
// India amounts are in rupees, Overseas amounts are in dollars; "total" columns are rupees.
// With no dollar-to-rupee rate for the month, every rupee figure that depends on a dollar amount is null.
const MARKETS = ['india', 'overseas']
const r2 = (n) => (n == null ? null : Math.round(n * 100) / 100)
// sum that stays null if any part is null (a rupee figure we cannot work out)
const sumN = (arr) => (arr.some((x) => x == null) ? null : arr.reduce((a, b) => a + b, 0))
const sum = (arr) => arr.reduce((a, b) => a + b, 0)
const money = (n) => (n == null ? '—' : `₹${n.toLocaleString('en-IN')}`)

// Exactly the month's own rate, or undefined when none has been set.
export const rateFor = (rates, month) => rates.find((r) => r.month === month)

function marketMonth(raw, m, key) {
  const d = m[key]
  const gst = key === 'india' ? (d.gross * raw.gstPct) / (100 + raw.gstPct) : 0
  const stores = raw.stores.map((s) => {
    const gross = d.gross * s.share
    const fee = ((s.onGross ? gross : gross - gst * s.share) * s.feePct) / 100
    return { name: s.name, gross, fee }
  })
  const fees = sum(stores.map((s) => s.fee))
  return { ...d, gst, fees, stores, net: d.gross - gst - fees - d.refunds }
}

function monthTotals(raw, db, month, keys) {
  const m = raw.months.find((x) => x.month === month)
  const rate = rateFor(db.rates, month)?.rate ?? null
  const per = Object.fromEntries(MARKETS.map((k) => [k, marketMonth(raw, m, k)]))
  const toInr = (k, v) => (k === 'india' ? v : rate == null ? null : v * rate)
  const aiInr = rate == null ? null : sum(keys.map((k) => per[k].aiCostUsd)) * rate // AI cost is billed in dollars
  const netInr = sumN(keys.map((k) => toInr(k, per[k].net)))
  const other = sum(db.otherCosts.filter((c) => c.month === month).map((c) => c.amount))
  const aws = raw.awsConnected ? m.awsCost : 0
  const shared = keys.length === 2 ? other + aws : 0 // shared costs count only when both markets are shown
  const profit = netInr == null || aiInr == null ? null : netInr - aiInr - shared
  return { m, rate, per, toInr, netInr, aiInr, other, aws, shared, profit }
}

export function buildRevenue(raw, db, { month, market = 'all' } = {}) {
  const months = raw.months.map((x) => x.month)
  month = month || months[months.length - 1]
  const keys = market === 'all' ? MARKETS : [market]
  const t = monthTotals(raw, db, month, keys)
  const { per, rate, toInr } = t
  const rateRow = rateFor(db.rates, month)
  const noRate = rate == null

  const col = (f) => ({ india: per.india[f], overseas: per.overseas[f], total: sumN(keys.map((k) => toInr(k, per[k][f]))) })
  const aiIndia = noRate ? null : per.india.aiCostUsd * rate
  const sales = [
    { label: 'Buyers paid', ...col('gross') },
    { label: '− GST', ...col('gst') },
    { label: '− Store and payment fees', ...col('fees') },
    { label: '− Refunds', ...col('refunds') },
    { label: '= Net revenue', ...col('net'), strong: true },
    { label: '− AI cost', india: aiIndia, overseas: per.overseas.aiCostUsd, total: t.aiInr },
    { label: '− Other costs', india: null, overseas: null, total: t.shared ? t.other : 0 },
    raw.awsConnected
      ? { label: '− AWS', india: null, overseas: null, total: t.shared ? t.aws : 0 }
      : { label: '− AWS (not counted until AWS is connected)', india: null, overseas: null, total: 0 },
    {
      label: '= Profit', strong: true, total: t.profit,
      india: aiIndia == null ? null : per.india.net - aiIndia, overseas: per.overseas.net - per.overseas.aiCostUsd,
    },
  ]

  const paying = sum(keys.map((k) => per[k].payingUsers))
  const newPaying = sum(keys.map((k) => per[k].payingUsers - per[k].repeat))
  const signups = sum(keys.map((k) => per[k].signups))
  const converted = sum(keys.map((k) => per[k].converted))
  const repeat = sum(keys.map((k) => per[k].repeat))
  const net = t.netInr
  const perMarket = (f) => `India ${money(r2(f.india))} · Overseas ${f.overseas == null ? '—' : `$${r2(f.overseas).toLocaleString('en-IN')}`}`
  const profitRow = sales[sales.length - 1]
  const netRow = sales[4]

  const monthRows = months.map((mm) => {
    const x = monthTotals(raw, db, mm, keys)
    const costs = x.aiInr == null ? null : x.aiInr + x.shared
    return { month: mm, netRevenue: r2(x.netInr), costs: r2(costs), profit: x.profit == null ? null : r2(x.profit) }
  })

  const byStore = raw.stores.map((s, i) => {
    const row = { through: s.name, passes: 0, buyersPaid: 0, fees: 0, refunds: 0, netRevenue: 0 }
    for (const k of keys) {
      const st = per[k].stores[i]
      const refunds = per[k].refunds * s.share
      const gst = (k === 'india' ? per[k].gst : 0) * s.share
      row.passes += Math.round(per[k].passes * s.share)
      for (const [f, v] of [['buyersPaid', st.gross], ['fees', st.fee], ['refunds', refunds], ['netRevenue', st.gross - gst - st.fee - refunds]]) {
        const c = toInr(k, v)
        row[f] = row[f] == null || c == null ? null : row[f] + c
      }
    }
    return Object.fromEntries(Object.entries(row).map(([a, b]) => [a, typeof b === 'number' ? r2(b) : b]))
  })

  const aiTotalUsd = sum(keys.map((k) => per[k].aiCostUsd))
  const byPlan = raw.plans.map((p) => {
    const planNet = net == null ? null : net * p.share
    const ai = noRate ? null : aiTotalUsd * p.aiShare * rate
    return {
      plan: p.plan, passes: Math.round(sum(keys.map((k) => per[k].passes)) * p.share),
      netRevenue: r2(planNet), aiCost: r2(ai), aiCostUsd: r2(aiTotalUsd * p.aiShare),
      margin: planNet ? r2(((planNet - ai) / planNet) * 100) : null,
    }
  })

  const g = raw.googleUnreported
  return {
    month, months, rate, noRate,
    alerts: [
      ...(noRate ? [{ id: 'rate', text: `No dollar-to-rupee rate is set for ${month}. Rupee figures that depend on dollar amounts are blank until you set one (see "Dollar-to-rupee rates" below).` }] : []),
      ...(g.count > 0 && g.oldestHours > 12
        ? [{ id: 'google', text: `${g.count} sales through Google's choice screen have not been reported to Google within 12 hours (oldest: ${g.oldestHours} h). Report them now.` }]
        : []),
    ],
    kpis: [
      { title: 'Paying users', value: String(paying), sub: `${newPaying} new this month` },
      { title: 'Passes sold', value: String(sum(keys.map((k) => per[k].passes))), sub: 'this month' },
      { title: 'Bought again', value: `${paying ? r2((repeat / paying) * 100) : 0}%`, sub: 'of the buyers' },
      { title: 'Revenue per paying user', value: net == null || !paying ? '—' : money(r2(net / paying)), sub: 'net revenue ÷ buyers' },
      { title: 'Profit margin', value: t.profit == null || !net ? '—' : `${r2((t.profit / net) * 100)}%`, sub: 'profit ÷ net revenue', negative: t.profit < 0 },
      { title: 'Net revenue', value: money(r2(net)), sub: perMarket(netRow) },
      { title: 'Profit', value: money(r2(t.profit)), sub: perMarket(profitRow), negative: t.profit < 0 },
      { title: 'Free → paid', value: `${signups ? r2((converted / signups) * 100) : 0}%`, sub: `of ${signups} sign-ups this month` },
    ],
    sales,
    salesNote: noRate
      ? 'No rate set for this month, so dollar amounts are not converted.'
      : `Total: dollars converted at ₹${rate.toFixed(4)} (${rateRow.source}). GST is ${raw.gstPct}% on Indian sales, included in the price.`,
    monthRows,
    byStore,
    storeNote: "Apple and Google Play keep 15% before GST; Razorpay's own fee applies on web sales, plus Google's 11% on sales through Google's choice screen. Refunds count in the month they happen. Test purchases never count.",
    byPlan,
    otherCosts: db.otherCosts.filter((c) => c.month === month),
    rates: [...db.rates].sort((a, b) => b.month.localeCompare(a.month)),
  }
}
