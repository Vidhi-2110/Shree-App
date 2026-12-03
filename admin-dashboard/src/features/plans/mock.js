// Mock only: the plan catalog and the passes list, answered from the shared in-memory database (passes are the users' payments).
import { db, nextId } from '@/lib/mock/db'
import { addAudit, diff } from '@/lib/mock/audit'
import { listPasses as listAllPasses, listPlans as listAllPlans } from '@/lib/mock/passes'

// The models marked for plans in the server's models.yaml (ADR-0052).
const MODELS = [
  { ref: 'google:gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite' },
  { ref: 'anthropic:claude-haiku-5-5', label: 'Claude Haiku 5.5' },
]
const planFor = (id) => db.plans.find((p) => p.id === id)
const planFields = (p) => ({ name: p.name, price: p.price, hours: p.hours, messages: p.messages, dailyLimit: p.dailyLimit, model: p.model, benefits: p.benefits, version: p.version })
const checkReason = (r) => { if (!r || r.trim().length < 5 || r.trim().length > 500) throw new Error('A reason of 5 to 500 characters is required.') }
const shown = (plan, message) => ({ plan: listAllPlans([plan], db.users)[0], message })

export const getPlans = (market) => listAllPlans(db.plans, db.users, { market })
export const getModels = () => MODELS

// data = { code, market, name, price, hours, messages, dailyLimit, model, benefits, reason } -> a draft until published
export function createPlan({ reason, code, market, ...data }) {
  checkReason(reason)
  if (db.plans.some((p) => p.code === code)) throw new Error('A plan with this code already exists.')
  const plan = { ...data, id: nextId(db.plans), code, market: market === 'india' ? 'India' : 'Overseas', status: 'draft', inApp: true, version: 1, stores: { appStore: null, googlePlay: null } }
  db.plans.push(plan)
  addAudit('plan.create', { type: 'plan', id: plan.id }, { changes: diff({}, planFields(plan)), reason })
  return shown(plan, 'Plan created as a draft. Publish it to start selling.')
}

// data = { name, price, hours, messages, dailyLimit, model, benefits, reason } -> a new version; buyers keep what they bought
export function changePlan(id, { reason, ...data }) {
  checkReason(reason)
  const plan = planFor(id)
  const was = planFields(plan)
  const stores = [plan.stores.appStore && 'App Store Connect', plan.stores.googlePlay && 'Play Console'].filter(Boolean)
  Object.assign(plan, data, { version: plan.version + 1 })
  addAudit('plan.version', { type: 'plan', id }, { changes: diff(was, planFields(plan)), reason })
  const reminder = was.price !== plan.price && stores.length
    ? ` The price changed: change it in ${stores.join(' and ')} too, or store buyers keep paying the old price while reports show the new one.`
    : ''
  return shown(plan, `Saved as a new version. New buyers get it; passes already sold keep theirs.${reminder}`)
}

// data = { appStore, googlePlay, reason } product IDs (empty = not in that store)
export function setPlanStores(id, data) {
  checkReason(data.reason)
  const plan = planFor(id)
  const was = plan.stores
  plan.stores = { appStore: data.appStore.trim() || null, googlePlay: data.googlePlay.trim() || null }
  addAudit('plan.store_products', { type: 'plan', id }, { changes: diff(was, plan.stores), reason: data.reason })
  return shown(plan, 'Store products saved. The app offers the pass in each store that has one.')
}

// action: publish | show | hide | retire (retired plans are never deleted; passes already sold run on)
export function planAction(id, action, reason) {
  checkReason(reason)
  const plan = planFor(id)
  const was = { status: plan.status, 'in app': plan.inApp ? 'shown' : 'hidden' }
  if (action === 'publish') plan.status = 'active'
  else if (action === 'retire') { plan.status = 'retired'; plan.inApp = false }
  else plan.inApp = action === 'show'
  const code = { publish: 'plan.publish', retire: 'plan.retire' }[action] ?? 'plan.visibility'
  addAudit(code, { type: 'plan', id }, { changes: diff(was, { status: plan.status, 'in app': plan.inApp ? 'shown' : 'hidden' }), reason })
  const message = { publish: 'Plan published.', retire: 'Plan retired. Passes already sold keep running.' }[action] ?? 'Plan updated.'
  return shown(plan, message)
}

// filters = { plan (a code), state, source, market }
export const getPasses = (filters = {}) => ({ items: listAllPasses(db.users, db.plans, filters), nextCursor: null })
