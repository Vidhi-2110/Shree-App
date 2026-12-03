// Mock only: passes are the users' payments, so one source feeds Users, Plans & passes and Revenue.
import { maskEmail } from '@/lib/mock/users'

export const NOW = Date.parse('2026-11-30T18:00:00Z')
const H = 36e5
export const iso = (t) => new Date(t).toISOString().slice(0, 19) + 'Z'

// live | queued | ended | ended_early | refunded (the server's codes)
export function passStatus(p) {
  if (p.status === 'refunded') return 'refunded'
  if (p.endedEarly) return 'ended_early'
  if (Date.parse(p.to) <= NOW) return 'ended'
  return Date.parse(p.from) > NOW ? 'queued' : 'live'
}
export const isOpen = (p) => ['live', 'queued'].includes(passStatus(p))

const LIMITS = { Free: 7, '1 hour': 120, '1 day': 600, '1 week': 2100, '1 month': 4500 }

// The user's plan and "pass until" follow from their passes.
export function recompute(u) {
  const open = u.payments.filter(isOpen)
  const live = open.find((p) => passStatus(p) === 'live')
  u.plan = live ? live.plan : 'Free'
  u.planUntil = open.length ? open.map((p) => p.to).sort().at(-1) : null
  u.messagesLimit = LIMITS[u.plan] ?? u.messagesLimit
  u.messagesLeft = Math.min(u.messagesLeft, u.messagesLimit)
}

// filters: plan (a code), state, source (purchase | complimentary), market
export function listPasses(users, plans, f = {}) {
  const code = (name) => plans.find((x) => x.name === name)?.code
  return users
    .flatMap((u) => u.payments.map((p) => ({
      id: p.id, userId: u.id, buyer: maskEmail(u.email), plan: p.plan, code: code(p.plan), status: passStatus(p), starts: p.from, ends: p.to,
      given: p.through === 'Complimentary', paidWith: p.through === 'Complimentary' ? 'Given by an admin' : `${p.through}${p.test ? ' (test)' : ''}`,
      paid: p.through === 'Complimentary' ? '—' : `₹${p.paid}`, market: u.market,
    })))
    .filter((r) => (
      (!f.plan || r.code === f.plan) && (!f.state || r.status === f.state)
      && (!f.source || (f.source === 'complimentary' ? r.given : !r.given))
      && (!f.market || f.market === 'all' || r.market.toLowerCase() === f.market)
    ))
    .sort((a, b) => b.starts.localeCompare(a.starts))
}

// Actions on a user's passes. Every one needs a reason (checked by the caller).
export function extendPass(u, hours) {
  const h = Number(hours)
  if (!(h >= 1 && h <= 720)) throw new Error('Extend by 1 to 720 hours at a time.')
  const last = u.payments.filter(isOpen).sort((a, b) => b.to.localeCompare(a.to))[0]
  if (!last) throw new Error('There is no live or queued pass to extend.')
  last.to = iso(Date.parse(last.to) + h * H)
  recompute(u)
}
// A complimentary pass lasts the plan's length; it starts now, or when the user's live and queued passes end.
export function givePass(u, plan) {
  const open = u.payments.filter(isOpen)
  const from = open.length ? Date.parse(open.map((p) => p.to).sort().at(-1)) : NOW
  u.payments.unshift({ id: `c${Date.now()}`, when: iso(NOW), plan: plan.name, paid: 0, through: 'Complimentary', status: 'paid', from: iso(from), to: iso(from + plan.hours * H) })
  recompute(u)
}
// The live pass ends now; queued ones start now, one after another. No money moves.
export function endLivePass(u) {
  const live = u.payments.find((p) => passStatus(p) === 'live')
  if (!live) throw new Error('There is no live pass to end.')
  live.endedEarly = true; live.to = iso(NOW)
  let t = NOW
  u.payments.filter((p) => passStatus(p) === 'queued').sort((a, b) => a.from.localeCompare(b.from)).forEach((p) => {
    const len = Date.parse(p.to) - Date.parse(p.from)
    p.from = iso(t); p.to = iso(t + len); t += len
  })
  recompute(u)
}

// ---- Plan catalog, in the screen's shape (features/plans/api.js turns GET /plans into the same) ----
export function listPlans(plans, users, f = {}) {
  const all = users.flatMap((u) => u.payments)
  return plans
    .filter((p) => !f.market || f.market === 'all' || p.market === 'both' || p.market.toLowerCase() === f.market)
    .map((p) => {
      const mine = all.filter((x) => x.plan === p.name)
      return {
        ...p, market: p.market.toLowerCase(), currency: p.market === 'Overseas' ? 'USD' : 'INR',
        sold: mine.filter((x) => x.paid > 0 && x.status !== 'refunded').length, live: mine.filter((x) => passStatus(x) === 'live').length,
      }
    })
}
