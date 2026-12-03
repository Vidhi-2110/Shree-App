import api, { call } from '@/lib/api'
import * as mock from '@/features/audit-log/mock'

// Read only: nobody can edit or delete an entry. filters = { who, action (a code), from, to } (dates are YYYY-MM-DD). Newest first.
export const getAuditLog = (filters = {}) => call(() => mock.getAuditLog(filters), () => api.get('/audit-log', { params: filters }))
// The names the Who filter offers.
export const getAuditPeople = () => call(() => mock.getAuditPeople(), () => api.get('/audit-log/people'))
