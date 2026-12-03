import api, { call, query } from '@/lib/api'
import { marketParam, money, words } from '@/lib/adapt'
import * as mock from '@/features/plans/mock'

// Plans: view to list; Plans: change for the rest, each with a reason (5 to 500 characters) in the audit log. A change
// to price or limits makes a new version; buyers keep what they bought. Prices travel in minor units (paise or cents).
const STORES = { app_store: 'App Store', google_play: 'Google Play', web: 'Web' }
const PROVIDERS = { app_store: 'Apple', google_play: 'Google Play', razorpay: 'Razorpay' }
const minor = (major) => Math.round(Number(major) * 100)
// Every change answers with the server's sentence (for a new price it says to change the stores too) and the plan.
const withMessage = (plan, message) => ({ plan, message })

function toPlan(p) {
  const v = p.current_version ?? {}
  return {
    id: p.id, code: p.code, name: v.name ?? p.code, status: p.status, inApp: p.visible_in_app,
    market: p.code === 'free' ? 'both' : p.market, currency: p.currency, price: v.price_minor / 100, hours: v.duration_hours,
    messages: v.message_limit, dailyLimit: v.daily_limit, model: v.reply_model_ref, version: v.version, benefits: v.benefits ?? [],
    sold: p.passes_sold, live: p.passes_live, stores: { appStore: p.app_store_product_id, googlePlay: p.google_play_product_id },
  }
}
const version = (d) => ({
  name: d.name.trim(), price_minor: minor(d.price), duration_hours: d.hours, message_limit: d.messages,
  daily_limit: d.dailyLimit, reply_model_ref: d.model, benefits: d.benefits,
})

// market: all | india | overseas (the free plan is in both)
export const getPlans = (market) => call(() => mock.getPlans(market),
  () => api.get('/plans', { params: { market: marketParam(market) } }), (d) => d.items.map(toPlan))
// The reply models an admin may choose for a plan (marked in the server's models.yaml; Plans: view): [{ ref, label }].
export const getModels = () => call(() => mock.getModels(), () => api.get('/models'),
  (d) => d.items.map((m) => ({ ref: m.model_ref, label: m.label })))

// data = { code, market, name, price, hours, messages, dailyLimit, model, benefits, reason } -> a draft until published
export const createPlan = (data) => call(() => mock.createPlan(data), () => api.post('/plans', {
  code: data.code.trim(), market: data.market, visible_in_app: true, version: version(data), reason: data.reason.trim(),
}), (p, message) => withMessage(toPlan(p), message))
// data = { name, price, hours, messages, dailyLimit, model, benefits, reason } -> a new version
export const changePlan = (id, data) => call(() => mock.changePlan(id, data), () => api.post(`/plans/${id}/versions`, {
  version: version(data), reason: data.reason.trim(),
}), (p, message) => withMessage(toPlan(p), message))
// data = { appStore, googlePlay, reason }: both product IDs every time; empty means not sold in that store
export const setPlanStores = (id, data) => call(() => mock.setPlanStores(id, data), () => api.put(`/plans/${id}/store-products`, {
  app_store_product_id: data.appStore.trim() || null, google_play_product_id: data.googlePlay.trim() || null, reason: data.reason.trim(),
}), (p, message) => withMessage(toPlan(p), message))
// action: publish | show | hide | retire, with a reason
const PLAN_ACTIONS = {
  publish: (id) => ['patch', `/plans/${id}`, { status: 'active' }],
  show: (id) => ['patch', `/plans/${id}`, { visible_in_app: true }],
  hide: (id) => ['patch', `/plans/${id}`, { visible_in_app: false }],
  retire: (id) => ['post', `/plans/${id}/retire`, {}],
}
export function planAction(id, action, reason) {
  const [method, path, body] = PLAN_ACTIONS[action](id)
  return call(() => mock.planAction(id, action, reason), () => api[method](path, { ...body, reason: reason.trim() }),
    (p, message) => withMessage(toPlan(p), message))
}

// Passes: every pass with the buyer's masked email, newest first, 100 at a time.
// filters = { plan (a code), state, source (purchase | complimentary), market }; cursor = the last page's nextCursor
export const getPasses = (filters = {}, cursor) => call(() => mock.getPasses(filters), () => api.get('/passes', {
  params: query({ plan: filters.plan, state: filters.state, source: filters.source, market: marketParam(filters.market), cursor }),
}), (d) => ({
  items: d.items.map((p) => ({
    id: p.id, userId: p.user_id, buyer: p.email_masked, plan: p.plan_name, status: p.state, starts: p.starts_at, ends: p.ends_at,
    given: p.source === 'complimentary',
    paidWith: p.source === 'complimentary' ? 'Given by an admin' : `${STORES[p.store] ?? words(p.store)} · ${PROVIDERS[p.provider] ?? words(p.provider)}`,
    paid: p.paid_minor == null ? '—' : money(p.paid_minor, p.currency),
  })),
  nextCursor: d.next_cursor,
}))
