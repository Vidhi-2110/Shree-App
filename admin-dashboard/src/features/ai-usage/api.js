import api, { call, query, USE_MOCK } from '@/lib/api'
import { count, marketParam, percent, rangeParams, usd, words } from '@/lib/adapt'
import { getAIUsage as mockAIUsage } from '@/features/ai-usage/mock'

const ALARM_SECONDS = 4 // first reply p95 over this is an alarm (PRD B3)
const seconds = (ms) => (ms == null ? null : Math.round(ms / 100) / 10)
const pct = (share) => percent(share) ?? '—'

// GET /ai-usage and GET /ai-usage/heaviest (AI usage: view) in the screen's shape.
function toAiUsage(d, heavy) {
  const t = d.tiles
  const p50 = seconds(d.speed.first_reply_p50_ms)
  const p95 = seconds(d.speed.first_reply_p95_ms)
  return {
    kpis: [
      { title: 'Cost today', value: usd(t.cost_today_usd), sub: 'today' },
      { title: 'Cost this month', value: usd(t.cost_this_month_usd), sub: 'month to date' },
      { title: 'Cost in these dates', value: usd(t.cost_in_range_usd), sub: `${d.daily.length} day${d.daily.length === 1 ? '' : 's'}` },
      {
        title: 'Cost per message', value: usd(t.cost_per_message_usd, 4),
        sub: t.cost_per_reply_worst_5pct_usd == null ? 'average' : `average · worst 5%: ${usd(t.cost_per_reply_worst_5pct_usd, 4)}`,
      },
      { title: 'Cache hit rate', value: t.cache_hit_rate == null ? '—' : `${percent(t.cache_hit_rate)}%`, sub: 'input read from the cache' },
      { title: 'First reply P50 / P95', value: p50 == null ? '—' : `${p50} s / ${p95} s`, sub: "time to Shree's first word" },
    ],
    allTime: [
      { label: 'Input tokens', value: count(d.all_time.input_tokens) },
      { label: 'Of which cached', value: count(d.all_time.cached_input_tokens) },
      { label: 'Output tokens', value: count(d.all_time.output_tokens) },
      { label: 'Total AI cost', value: usd(d.all_time.cost_usd) },
      { label: 'Average per user', value: usd(d.all_time.avg_cost_per_user_usd, 4) },
      { label: 'Accounts since deleted', value: usd(d.all_time.deleted_accounts_cost_usd), hint: 'kept without names, for the books' },
    ],
    tokensPerDay: d.daily.map((x) => ({
      date: x.date, uncached: x.input_tokens - x.cached_input_tokens, cached: x.cached_input_tokens, output: x.output_tokens,
    })),
    costPerDay: d.daily.map((x) => ({ date: x.date, value: Math.round(Number(x.cost_usd) * 100) / 100 })),
    quality: {
      replies: d.quality.replies, fallbackPct: pct(d.quality.fallback_rate), errorPct: pct(d.quality.error_rate),
      cutoffPct: pct(d.quality.cut_rate), p95, alarmThreshold: ALARM_SECONDS, alarmOn: p95 != null && p95 > ALARM_SECONDS,
    },
    costByPurpose: d.by_purpose_model.map((r) => ({
      name: `${words(r.purpose)} · ${r.model_ref}${r.is_fallback ? ' (fallback)' : ''}`, calls: r.calls,
      input: r.input_tokens, cached: r.cached_input_tokens, output: r.output_tokens, cost: Number(r.cost_usd),
    })),
    heaviestUsers: heavy.items.map((u) => ({
      id: u.user_id, user: u.email_masked, plan: words(u.plan_code),
      input30: u.input_tokens_30d, output30: u.output_tokens_30d, cost30d: Number(u.cost_30d_usd),
      inputAll: u.input_tokens_all_time, outputAll: u.output_tokens_all_time, costAll: Number(u.cost_all_time_usd),
    })),
  }
}

// filters = { market: 'all' | 'india' | 'overseas', range: 'today' | '7d' | '30d', or from / to as YYYY-MM-DD }
export async function getAIUsage(filters = {}) {
  if (USE_MOCK) return call(() => mockAIUsage(filters))
  const market = marketParam(filters.market)
  const [usage, heavy] = await Promise.all([
    call(null, () => api.get('/ai-usage', { params: query({ market, ...rangeParams(filters) }) })),
    call(null, () => api.get('/ai-usage/heaviest', { params: { market, limit: 20 } })),
  ])
  return toAiUsage(usage, heavy)
}
