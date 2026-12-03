import api, { call } from '@/lib/api'
import { getAIUsage as mockAIUsage } from '@/features/ai-usage/mock'

// filters = { market: 'all' | 'india' | 'overseas', range: 'today' | '7d' | '30d', or from / to as YYYY-MM-DD }
export const getAIUsage = (filters = {}) =>
  call(() => mockAIUsage(filters), () => api.get('/ai-usage', { params: filters }))
