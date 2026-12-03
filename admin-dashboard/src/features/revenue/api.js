import api, { call } from '@/lib/api'
import * as mock from '@/features/revenue/mock'

// filters = { month: 'YYYY-MM', market: 'all' | 'india' | 'overseas' }
export const getRevenue = (filters = {}) => call(() => mock.getRevenue(filters), () => api.get('/revenue', { params: filters }))
// Costs that are not AI or AWS (tools, marketing...). data = { month, name, category, amount }
export const addCost = (data) => call(() => mock.addCost(data), () => api.post('/revenue/costs', data))
export const deleteCost = (id) => call(() => mock.deleteCost(id), () => api.delete(`/revenue/costs/${id}`))
// One dollar-to-rupee rate a month. data = { month, rate }
export const setRate = (data) => call(() => mock.setRate(data), () => api.put('/revenue/rates', data))
