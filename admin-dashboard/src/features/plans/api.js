import api, { call } from '@/lib/api'
import * as mock from '@/features/plans/mock'

// Plans: view for everyone with the screen; change = admin only (the backend must check). A change to price or limits makes
// a new version; buyers keep what they bought.
export const getPlans = (filters = {}) => call(() => mock.getPlans(filters), () => api.get('/plans', { params: filters }))
// data = { name, market, price, hours, messages, dailyLimit, model, benefits: [] } -> a draft until published
export const createPlan = (data) => call(() => mock.createPlan(data), () => api.post('/plans', data))
// data = { name, price, hours, messages, dailyLimit, model, benefits, reason } -> a new version
export const changePlan = (id, data) => call(() => mock.changePlan(id, data), () => api.post(`/plans/${id}/versions`, data))
// data = { appStore, googlePlay } product IDs
export const setPlanStores = (id, data) => call(() => mock.setPlanStores(id, data), () => api.put(`/plans/${id}/stores`, data))
// action: 'publish' | 'show' | 'hide' | 'retire'
export const planAction = (id, action) => call(() => mock.planAction(id, action), () => api.post(`/plans/${id}/${action}`))

// Passes: every pass, with the buyer's masked email. filters = { plan, status, kind ('paid' | 'given'), market }
export const getPasses = (filters = {}) => call(() => mock.getPasses(filters), () => api.get('/passes', { params: filters }))
export const getPassBuyer = (userId) => call(() => mock.getPassBuyer(userId), () => api.get(`/users/${userId}`))
// action: extend | complimentary | endPass | refund. payload: { reason, hours?, plan?, start?, paymentId? }
export const passAction = (userId, action, payload) =>
  call(() => mock.passAction(userId, action, payload), () => api.post(`/users/${userId}/actions`, { action, ...payload }))
