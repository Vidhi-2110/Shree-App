import api, { call, query, USE_MOCK } from '@/lib/api'
import { marketParam, money, percent, words } from '@/lib/adapt'
import * as mock from '@/features/users/mock'

// Users: metadata only, emails masked, no chat content. Status, group, market and sort are the server's codes.
const STORES = { app_store: 'App Store', google_play: 'Google Play', web: 'Web' }
const PROVIDERS = { app_store: 'Apple', google_play: 'Google Play', razorpay: 'Razorpay' }

const toRow = (u) => ({
  id: u.id, email: u.email_masked, signedUp: u.signed_up_at, lastActive: u.last_active_at, activity: u.activity_group,
  plan: words(u.plan_code), messages: u.messages, inputTokens: u.input_tokens, outputTokens: u.output_tokens,
  cost30d: Number(u.cost_30d_usd), costAll: Number(u.cost_all_time_usd), status: u.status,
})

// filters = { q, group, status, gender, plan, market, from, to, sort, order }; cursor = the last page's nextCursor
export const getUsers = (filters = {}, cursor) => call(() => mock.getUsers(filters), () => api.get('/users', {
  params: query({
    query: filters.q?.trim(), group: filters.group, status: filters.status, gender: filters.gender, plan: filters.plan,
    market: marketParam(filters.market), signed_up_from: filters.from, signed_up_to: filters.to,
    sort: filters.sort, order: filters.order, cursor,
  }),
}), (d) => ({ items: d.items.map(toRow), nextCursor: d.next_cursor, total: d.total }))

// GET /users/{id} in the page's shape.
function toUser(d) {
  const { account: a, consent: c, activity: act, plan: p, figures: f } = d
  const paid = [p.paid_so_far_paise && money(p.paid_so_far_paise, 'INR'), p.paid_so_far_cents && money(p.paid_so_far_cents, 'USD')]
  return {
    id: a.id, email: a.email_masked, name: a.name ?? '—', gender: a.gender ?? '—', signedUp: a.signed_up_at, setUp: a.onboarded,
    market: a.market, country: a.country, cameBack: a.returned_after_deletion, status: a.status,
    terms: c.terms_version, privacy: c.privacy_version, termsAt: c.accepted_at, ageConfirmed: c.age_18_plus_at,
    messages: act.messages, lastActive: act.last_active_at, activity: act.activity_group, reports: act.reports_filed,
    phones: act.devices.map((x) => ({ model: x.device_model ?? '—', platform: x.platform, lastSeen: x.last_seen_at, signedIn: x.logged_in })),
    passLive: p.plan_code !== 'free', plan: p.pass_name ?? 'Free', passSource: p.pass_source, passUntil: p.pass_ends_at,
    purchases: p.passes_bought, paid: paid.filter(Boolean).join(' + ') || money(0, a.market === 'overseas' ? 'USD' : 'INR'),
    messagesUsed: p.messages_used, messageLimit: p.message_limit,
    cost30d: Number(f.cost_30d_usd), costAll: Number(f.cost_all_time_usd),
    perMessage: f.cost_per_message_usd == null ? null : Number(f.cost_per_message_usd), cacheHitRate: percent(f.cache_hit_rate),
  }
}
export const getUser = (id) => call(() => mock.getUser(id), () => api.get(`/users/${id}`), toUser)

// A user's AI use for one period: today | 7d | 30d | all.
export const getUserUsage = (id, period) => call(() => mock.getUserUsage(id, period),
  () => api.get(`/users/${id}/usage`, { params: { period } }), (d) => ({
    rows: d.rows.map((r) => ({
      purpose: r.purpose, calls: r.calls, input: r.input_tokens, cached: r.cached_input_tokens, output: r.output_tokens, cost: Number(r.cost_usd),
    })),
    daily: d.daily.map((x) => ({ date: x.date, value: Number(x.cost_usd) })),
  }))

// A user's payments (Revenue: view). Only a payment the server marks can_refund gets the Refund button.
export const getUserPayments = (id) => call(() => mock.getUserPayments(id), () => api.get(`/users/${id}/orders`), (d) => d.items.map((o) => ({
  id: o.order_id, when: o.created_at, plan: o.plan_name, paid: money(o.amount_minor, o.currency),
  through: `${STORES[o.store] ?? words(o.store)}${o.provider ? ` · ${PROVIDERS[o.provider] ?? words(o.provider)}` : ''}`,
  status: o.status, refundedBy: o.refunded_by, test: o.is_test, canRefund: o.can_refund,
  pass: o.pass?.status, from: o.pass?.starts_at, to: o.pass?.ends_at,
})))

// Support actions: each its own endpoint, each with a reason (5 to 500 characters) that the server logs.
// payload = { reason, market?, paymentId?, hours?, plan? (a plan code) }
const ACTIONS = {
  suspend: (id) => [`/users/${id}/suspend`],
  reactivate: (id) => [`/users/${id}/unsuspend`],
  logout: (id) => [`/users/${id}/logout-all`],
  market: (id, p) => [`/users/${id}/market`, { market: p.market }],
  delete: (id) => [`/users/${id}/delete`, { confirm: 'DELETE' }],
  refund: (_, p) => [`/orders/${p.paymentId}/refund`],
  extend: (id, p) => [`/users/${id}/passes/extend`, { hours: Number(p.hours) }],
  complimentary: (id, p) => [`/users/${id}/passes/give`, { plan_code: p.plan }],
  endPass: (id) => [`/users/${id}/passes/end`],
}
export function userAction(id, action, payload) {
  if (USE_MOCK) return call(() => mock.userAction(id, action, payload))
  const [path, body = {}] = ACTIONS[action](id, payload)
  return call(null, () => api.post(path, { ...body, reason: payload.reason.trim() }))
}

// The plans (Plans: view), for the plan filter and for a complimentary pass: { code, name, market, hours, onSale }.
export const getPlanChoices = () => call(() => mock.getPlanChoices(), () => api.get('/plans'), (d) => d.items
  .filter((p) => p.current_version)
  .map((p) => ({
    code: p.code, name: p.current_version.name, market: p.market, hours: p.current_version.duration_hours,
    onSale: p.status === 'active' && p.current_version.price_minor > 0,
  })))
