// Mock only: Revenue & profit, the other costs and the dollar-to-rupee rates, answered from the shared in-memory database.
import { db, me, nextId, seeds } from '@/lib/mock/db'
import { addAudit, fresh } from '@/lib/mock/audit'
import { buildRevenue } from '@/lib/mock/revenue'

// filters = { month: 'YYYY-MM', market: 'all' | 'india' | 'overseas' }
export const getRevenue = (filters = {}) => buildRevenue(seeds.revenue, db, filters)

export function addCost(data) {
  const cost = { ...data, id: nextId(db.otherCosts), amount: Number(data.amount), by: me() }
  db.otherCosts.push(cost)
  addAudit('add-cost', { type: 'cost', id: cost.id }, { changes: fresh({ name: data.name, month: data.month, category: data.category, 'amount (₹)': cost.amount }) })
}

export function deleteCost(id) {
  const c = db.otherCosts.find((x) => x.id === id)
  db.otherCosts = db.otherCosts.filter((x) => x.id !== id)
  addAudit('delete-cost', { type: 'cost', id }, { changes: [{ field: 'cost', before: `${c?.name} (₹${c?.amount})`, after: 'deleted' }] })
}

export function setRate(data) {
  const old = db.rates.find((r) => r.month === data.month)
  db.rates = db.rates.filter((r) => r.month !== data.month)
  db.rates.push({ id: nextId(db.rates), month: data.month, rate: Number(data.rate), source: 'Set by admin', by: me() })
  addAudit('set-rate', { type: 'rate', id: data.month }, { changes: [{ field: `₹ per $ for ${data.month}`, before: old?.rate ?? '—', after: Number(data.rate) }] })
}
