// Mock only: the plan catalog and the passes list, answered from the shared in-memory database (passes are the users' payments).
import { db, nextId } from '@/lib/mock/db'
import { addAudit, diff } from '@/lib/mock/audit'
import { listPasses as listAllPasses, listPlans as listAllPlans } from '@/lib/mock/passes'
import { getUserWithPasses, userAction } from '@/lib/mock/userActions'

const planFor = (id) => db.plans.find((p) => p.id === id)
const planFields = (p) => ({ name: p.name, price: p.price, hours: p.hours, messages: p.messages, dailyLimit: p.dailyLimit, model: p.model, benefits: p.benefits, version: p.version })
const checkReason = (r) => { if (!r || r.trim().length < 5 || r.trim().length > 500) throw new Error('A reason of 5 to 500 characters is required.') }

// filters = { market }
export const getPlans = (filters = {}) => listAllPlans(db.plans, db.users, filters)

// data = { name, market, price, hours, messages, dailyLimit, model, benefits: [] } -> a draft until published
export function createPlan(data) {
  if (data.benefits.length > 6) throw new Error('Up to 6 benefits.')
  const plan = { ...data, id: nextId(db.plans), code: data.name.toLowerCase().replace(/\s+/g, '-'), status: 'draft', inApp: false, version: 1, stores: { appStore: null, googlePlay: null } }
  db.plans.push(plan)
  addAudit('create-plan', { type: 'plan', id: plan.id }, { changes: diff({}, planFields(plan)) })
  return plan
}

// data = { name, price, hours, messages, dailyLimit, model, benefits, reason } -> a new version; buyers keep what they bought
export function changePlan(id, { reason, ...data }) {
  checkReason(reason)
  if (data.benefits.length > 6) throw new Error('Up to 6 benefits.')
  const plan = planFor(id)
  const was = planFields(plan)
  Object.assign(plan, data, { version: plan.version + 1 })
  addAudit('change-plan', { type: 'plan', id }, { changes: diff(was, planFields(plan)), reason })
  return plan
}

// data = { appStore, googlePlay } product IDs (empty = not in that store)
export function setPlanStores(id, data) {
  const plan = planFor(id)
  const was = plan.stores
  plan.stores = { appStore: data.appStore?.trim() || null, googlePlay: data.googlePlay?.trim() || null }
  addAudit('set-store-products', { type: 'plan', id }, { changes: diff(was, plan.stores) })
  return plan
}

// action: 'publish' | 'show' | 'hide' | 'retire' (retired plans are never deleted; passes already sold run on)
export function planAction(id, action) {
  const plan = planFor(id)
  const was = { status: plan.status, 'in app': plan.inApp ? 'shown' : 'hidden' }
  if (action === 'publish') plan.status = 'active'
  else if (action === 'retire') { plan.status = 'retired'; plan.inApp = false }
  else if (plan.status !== 'active') throw new Error('Only an active plan can be shown in the app.')
  else plan.inApp = action === 'show'
  addAudit(`${action}-plan`, { type: 'plan', id }, { changes: diff(was, { status: plan.status, 'in app': plan.inApp ? 'shown' : 'hidden' }) })
  return plan
}

// filters = { plan, status, kind ('paid' | 'given'), market }
export const getPasses = (filters = {}) => listAllPasses(db.users, filters)
// The buyer beside the list: their live pass, payments (with pass status) and totals.
export const getPassBuyer = (userId) => getUserWithPasses(userId)
// Extend, give a complimentary pass, end the live pass, or refund a payment. A reason is required.
export const passAction = (userId, action, payload) => userAction(userId, action, payload)
