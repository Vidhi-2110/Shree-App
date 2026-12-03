// Mock only: passes are the users' payments, so one source feeds Users, Plans & passes and Revenue.
// The real backend should return the same shapes from GET /plans, GET /passes and the user endpoints.
import { maskEmail } from '@/lib/mock/users'

export const NOW = Date.parse('2026-11-30T18:00:00Z')
const H = 36e5
export const iso = (t) => new Date(t).toISOString().slice(0, 19) + 'Z'

// live | queued | ended | ended early | refunded
export function passStatus(p) {
  if (p.status === 'refunded') return 'refunded'
  if (p.endedEarly) return 'ended early'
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

// filters: plan, status, kind ('paid' | 'given'), market
export function listPasses(users, f = {}) {
  return users
    .flatMap((u) => u.payments.map((p) => ({
      id: p.id, userId: u.id, buyer: maskEmail(u.email), plan: p.plan, status: passStatus(p), starts: p.from, ends: p.to,
      paidWith: `${p.through}${p.test ? ' (test)' : ''}`, paid: p.paid, given: p.paid === 0 && p.through === 'Complimentary', market: u.market,
    })))
    .filter((r) => (
      (!f.plan || r.plan === f.plan) && (!f.status || r.status === f.status)
      && (!f.kind || (f.kind === 'given' ? r.given : !r.given))
      && (!f.market || f.market === 'all' || r.market.toLowerCase() === f.market)
    ))
    .sort((a, b) => b.ends.localeCompare(a.ends))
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
export function givePass(u, plan, hours, after) {
  const open = u.payments.filter(isOpen)
  const from = after && open.length ? Date.parse(open.map((p) => p.to).sort().at(-1)) : NOW
  const h = Number(hours)
  if (!(h >= 1 && h <= 8760)) throw new Error('Give 1 to 8,760 hours.')
  u.payments.unshift({ id: `c${Date.now()}`, when: iso(NOW), plan, paid: 0, through: 'Complimentary', status: 'paid', from: iso(from), to: iso(from + h * H) })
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

// ---- Plan catalog ----
export function listPlans(plans, users, f = {}) {
  const all = users.flatMap((u) => u.payments)
  return plans
    .filter((p) => !f.market || f.market === 'all' || p.market === 'both' || p.market.toLowerCase() === f.market)
    .map((p) => {
      const mine = all.filter((x) => x.plan === p.name)
      return { ...p, sold: mine.filter((x) => x.paid > 0 && x.status !== 'refunded').length, live: mine.filter((x) => passStatus(x) === 'live').length }
    })
}
