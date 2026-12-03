// Mock only: the user list and one user's page, answered from the shared in-memory database (metadata only, emails masked).
import { db } from '@/lib/mock/db'
import { listUsers, usage, userDetail } from '@/lib/mock/users'
import { userAction, userPayments } from '@/lib/mock/userActions'

// filters = { q, group, status, gender, plan, market, from, to, sort, order }
export const getUsers = (filters = {}) => listUsers(db.users, db.plans, filters)
export const getUser = (id) => userDetail(db.users, id)
export const getUserUsage = (id, period) => usage(db.users.find((u) => u.id === id), period)
export const getUserPayments = (id) => userPayments(id)
export { userAction }
export const getPlanChoices = () => db.plans.map((p) => ({
  code: p.code, name: p.name, market: p.market.toLowerCase(), hours: p.hours, onSale: p.status === 'active' && p.price > 0,
}))
