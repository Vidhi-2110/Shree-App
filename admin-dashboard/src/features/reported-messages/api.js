import api, { call } from '@/lib/api'
import * as mock from '@/features/reported-messages/mock'

// A report is a ticket. The list does not include the conversation. Opening one (getReportDetail) is logged in the audit log.
// A developer only gets the tickets assigned to them (the backend must enforce this).
// filters = { market, status ('Open' | 'Resolved' | one status), reason }
export const getReportedMessages = (filters = {}) =>
  call(() => mock.getReportedMessages(filters), () => api.get('/reported-messages', { params: filters }))
export const getReportDetail = (id) =>
  call(() => mock.getReportDetail(id), () => api.get(`/reported-messages/${id}`)) // the backend must write the audit entry here
// data = { assignedTo, status, promptFix, comment }
export const updateReport = (id, data) =>
  call(() => mock.updateReport(id, data), () => api.patch(`/reported-messages/${id}`, data))
// data = { reason, assignedTo }. Only owners and admins.
export const reopenReport = (id, data) =>
  call(() => mock.reopenReport(id, data), () => api.post(`/reported-messages/${id}/reopen`, data))
// Who a ticket can be assigned to.
export const getAssignees = () => call(() => mock.getAssignees(), () => api.get('/reported-messages/assignees'))
