import api, { call } from '@/lib/api'
import * as mock from '@/features/aws-cost/mock'

// filters = { env: 'production' | 'staging', month: 'YYYY-MM' }
export const getAWSCost = (filters = {}) => call(() => mock.getAWSCost(filters), () => api.get('/aws-cost', { params: filters }))
// Admin only (the backend must check the role too). data = { monthly, alertPct }
export const updateAWSBudget = (env, data) =>
  call(() => mock.updateAWSBudget(env, data), () => api.put(`/aws-cost/budget/${env}`, data))
