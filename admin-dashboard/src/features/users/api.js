import api, { call } from '@/lib/api'
import * as mock from '@/features/users/mock'

// Users: metadata only, emails masked, no chat content.
// filters = { q, group, status, gender, plan, market, from, to, sort }
export const getUsers = (filters = {}) => call(() => mock.getUsers(filters), () => api.get('/users', { params: filters }))
// One user. payments carry pass: live | queued | ended | ended early | refunded
export const getUser = (id) => call(() => mock.getUser(id), () => api.get(`/users/${id}`))
// Support actions. A reason is required and the backend logs every one.
// action: suspend | reactivate | logout | market | delete | refund | extend | complimentary | endPass
// payload: { reason, market?, paymentId?, hours?, plan?, start? ('now' | 'after' the live pass) }
export const userAction = (id, action, payload) =>
  call(() => mock.userAction(id, action, payload), () => api.post(`/users/${id}/actions`, { action, ...payload }))
// The plans a complimentary pass can be.
export const getAssignablePlans = () => call(() => mock.getAssignablePlans(), () => api.get('/plans'))
