import api, { call } from '@/lib/api'
import { getDashboard as mockDashboard } from '@/features/dashboard/mock'

// filters = { market: 'all' | 'india' | 'overseas', range: 'today' | '7d' | '30d', or from / to as YYYY-MM-DD }
export const getDashboard = (filters = {}) =>
  call(() => mockDashboard(filters), () => api.get('/dashboard', { params: filters }))
