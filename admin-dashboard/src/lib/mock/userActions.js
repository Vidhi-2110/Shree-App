// Mock only: support actions on one user (suspend, refund, extend a pass...), shared by the Users and Plans & passes screens.
// Same rules as the server: a reason of 5 to 500 characters, every action in the audit log.
import { db } from '@/lib/mock/db'
import { addAudit, shown } from '@/lib/mock/audit'
import { endLivePass, extendPass, givePass, passStatus, recompute } from '@/lib/mock/passes'

// One user's payments, newest first, each with its pass (live | queued | ended | ended_early | refunded).
export function userPayments(id) {
  const u = db.users.find((x) => x.id === id)
  return u.payments.filter((p) => p.through !== 'Complimentary').map((p) => ({
    id: p.id, when: p.when, plan: p.plan, paid: `₹${p.paid}`, through: p.through, status: p.status, refundedBy: p.refundedBy,
    test: p.test, canRefund: p.status === 'paid' && p.paid > 0 && !p.test && p.through.includes('Razorpay'),
    pass: passStatus(p), from: p.from, to: p.to,
  }))
}

const AUDIT_CODES = {
  suspend: 'user.suspend', reactivate: 'user.unsuspend', logout: 'user.logout_all', market: 'user.market', delete: 'user.delete',
  refund: 'order.refund', extend: 'pass.extend', complimentary: 'pass.give', endPass: 'pass.end',
}

// action: suspend | reactivate | logout | market | delete | refund | extend | complimentary | endPass
// payload: { reason, market?, paymentId?, hours?, plan? (a plan code) }
export function userAction(id, action, payload) {
  const u = db.users.find((x) => x.id === id && x.status !== 'Deleted')
  if (!u) throw Object.assign(new Error('No user with this ID.'), { status: 404 })
  const reason = payload.reason?.trim() ?? ''
  if (reason.length < 5) throw new Error('Give a reason of at least 5 characters.')
  const was = { status: u.status, market: u.market, plan: u.plan, ends: u.planUntil }
  const changes = []
  const ch = (field, before, after) => changes.push({ field, before: shown(before), after: shown(after) })
  if (action === 'suspend') { u.status = 'Suspended'; ch('status', was.status, u.status) }
  else if (action === 'reactivate') { u.status = 'Active'; ch('status', was.status, u.status) }
  else if (action === 'logout') { ch('phones signed in', u.phones.filter((p) => p.signedIn).length, 0); u.phones.forEach((p) => { p.signedIn = false }) }
  else if (action === 'market') { u.market = payload.market === 'india' ? 'India' : 'Overseas'; ch('market', was.market, u.market) }
  else if (action === 'delete') { u.status = 'Deleted'; u.phones.forEach((p) => { p.signedIn = false }); ch('status', was.status, 'deleted') }
  else if (action === 'refund') {
    // Whole amount back through Razorpay; only for payments taken by our own checkout. The pass it bought goes.
    const p = u.payments.find((x) => x.id === payload.paymentId)
    if (!p || p.status !== 'paid' || !p.through.includes('Razorpay')) throw new Error('Only a paid order from our checkout (Razorpay) can be refunded here.')
    p.status = 'refunded'; p.refundedBy = 'admin'
    recompute(u)
    ch('payment', `₹${p.paid} paid`, 'refunded'); ch('plan', was.plan, u.plan)
  }
  else if (action === 'extend') { extendPass(u, payload.hours); ch('pass ends at', was.ends, u.planUntil) }
  else if (action === 'complimentary') {
    const plan = db.plans.find((p) => p.code === payload.plan)
    givePass(u, plan)
    ch('plan', was.plan, u.plan); ch('complimentary pass', '—', `${plan.name} for ${plan.hours} h`); ch('ends at', was.ends, u.planUntil)
  }
  else if (action === 'endPass') { endLivePass(u); ch('plan', was.plan, u.plan); ch('live pass', 'live', 'ended early') }
  addAudit(AUDIT_CODES[action], { type: 'user', id: u.id, userId: u.id }, { changes, reason })
}
