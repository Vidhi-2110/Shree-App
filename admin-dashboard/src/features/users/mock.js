// Mock only: the user list and one user's page, answered from the shared in-memory database (metadata only, emails masked).
import { db } from '@/lib/mock/db'
import { listUsers } from '@/lib/mock/users'
import { listPlans } from '@/lib/mock/passes'
import { getUserWithPasses, userAction } from '@/lib/mock/userActions'

// filters = { q, group, status, gender, plan, market, from, to, sort }
export const getUsers = (filters = {}) => listUsers(db.users, filters)
export const getUser = (id) => getUserWithPasses(id)
export { userAction }
// The plans a complimentary pass can be.
export const getAssignablePlans = () => listPlans(db.plans, db.users)
