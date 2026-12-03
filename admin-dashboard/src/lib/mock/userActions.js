// Mock only: support actions on one user (suspend, refund, extend a pass...), shared by the Users and Plans & passes screens.
import { db, me } from '@/lib/mock/db'
import { addAudit, shown } from '@/lib/mock/audit'
import { userDetail } from '@/lib/mock/users'
import { endLivePass, extendPass, givePass, passStatus, recompute } from '@/lib/mock/passes'

// One user's page: the user, with each payment's pass status (live | queued | ended | ended early | refunded).
export function getUserWithPasses(id) {
  const d = userDetail(db.users, id)
  return { ...d, payments: d.payments.map((p) => ({ ...p, pass: passStatus(p) })) }
}

const AUDIT_CODES = {
  suspend: 'suspend', reactivate: 'reactivate', logout: 'logout-everywhere', market: 'change-market', delete: 'delete-user',
  refund: 'refund', extend: 'extend-pass', complimentary: 'give-pass', endPass: 'end-pass',
}

// A reason is required and every action is logged.
// action: suspend | reactivate | logout | market | delete | refund | extend | complimentary | endPass
// payload: { reason, market?, paymentId?, hours?, plan?, start? ('now' | 'after' the live pass) }
export function userAction(id, action, payload) {
  const u = db.users.find((x) => x.id === id)
  if (!payload.reason?.trim()) throw new Error('A reason is required.')
  const was = { status: u.status, market: u.market, plan: u.plan, ends: u.planUntil }
  const changes = []
  const ch = (field, before, after) => changes.push({ field, before: shown(before), after: shown(after) })
  if (action === 'suspend') { u.status = 'Suspended'; ch('status', was.status, u.status) }
  else if (action === 'reactivate') { u.status = 'Active'; ch('status', was.status, u.status) }
  else if (action === 'logout') { ch('phones signed in', u.phones.filter((p) => p.signedIn).length, 0); u.phones.forEach((p) => { p.signedIn = false }) }
  else if (action === 'market') { u.market = payload.market; ch('market', was.market, u.market) }
  else if (action === 'delete') { u.status = 'Deleted'; u.phones.forEach((p) => { p.signedIn = false }); ch('status', was.status, u.status) }
  else if (action === 'refund') {
    // Whole amount back through Razorpay; only for payments taken by our own checkout. The pass it bought goes.
    const p = u.payments.find((x) => x.id === payload.paymentId)
    if (!p || p.status !== 'paid' || !p.through.includes('Razorpay')) throw new Error('Only a paid payment through our checkout can be refunded here.')
    p.status = 'refunded'; p.refundedBy = me()
    recompute(u)
    ch('payment', `₹${p.paid} paid`, 'refunded'); ch('plan', was.plan, u.plan)
  }
  else if (action === 'extend') { extendPass(u, payload.hours); ch('pass ends at', was.ends, u.planUntil) }
  else if (action === 'complimentary') {
    givePass(u, payload.plan, payload.hours, payload.start === 'after')
    ch('plan', was.plan, u.plan); ch('complimentary pass', '—', `${payload.plan} for ${payload.hours} h`); ch('ends at', was.ends, u.planUntil)
  }
  else if (action === 'endPass') { endLivePass(u); ch('plan', was.plan, u.plan); ch('live pass', 'live', 'ended early') }
  addAudit(AUDIT_CODES[action], { type: 'user', id: u.id, userId: u.id }, { changes, reason: payload.reason })
}
