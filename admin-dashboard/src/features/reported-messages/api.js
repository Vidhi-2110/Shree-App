import api, { call, query } from '@/lib/api'
import { marketParam } from '@/lib/adapt'
import { reportStatus } from '@/config/constants'
import * as mock from '@/features/reported-messages/mock'

// A report is a ticket. The list leaves out the reported text; opening one (getReportDetail) shows it and is in the
// audit log. The server shows a developer only the tickets assigned to them, and lets only owners and admins assign.
const toRow = (r) => ({
  id: r.id, reportedAt: r.created_at, reason: r.reason, status: r.status, model: r.model_ref ?? '—', persona: r.persona_version ?? '—',
  assignedToId: r.assigned_to_id, assignedTo: r.assigned_to, assignedAt: r.assigned_at, closed: r.times_closed, reopened: r.times_reopened,
})

// One history entry as a sentence. `by` is null when that team member has since been removed.
function sentence(e) {
  const by = e.by ?? 'A removed team member'
  if (e.kind === 'assigned') return e.assigned_to ? `${by} assigned it to ${e.assigned_to}` : `${by} unassigned it`
  if (e.kind === 'status') return `${by} moved it to ${reportStatus(e.status)}`
  if (e.kind === 'comment') return `${by} commented: ${e.text}`
  if (e.kind === 'closed') return `${by} closed it as ${reportStatus(e.status)}: ${e.text}`
  if (e.kind === 'reopened') return `${by} reopened it (${e.text}) and assigned it to ${e.assigned_to ?? 'nobody'}`
  return `${by}: ${e.text ?? e.kind}`
}

const toTicket = (r) => ({
  ...toRow(r),
  shreeMessage: r.reported_text, userNote: r.note,
  resolution: r.resolution && { status: r.resolution.status, by: r.resolution.by ?? 'A removed team member', at: r.resolution.at, text: r.resolution.text },
  history: [
    { at: r.created_at, text: 'Reported by a user (who is never shown)' },
    ...r.history.map((e) => ({ at: e.created_at, text: sentence(e) })),
  ],
})
// Every change answers with the saved ticket and the server's sentence (who was emailed).
const saved = (r, message) => ({ ticket: toTicket(r), message })

// filters = { market, status (one status, or open | resolved), reason }; cursor = the last page's nextCursor
export const getReportedMessages = (filters = {}, cursor) => call(() => mock.getReportedMessages(filters), () => api.get('/reports', {
  params: query({ market: marketParam(filters.market), status: filters.status, reason: filters.reason, cursor }),
}), (d) => ({ items: d.items.map(toRow), nextCursor: d.next_cursor, total: d.total }))
export const getReportDetail = (id) => call(() => mock.getReportDetail(id), () => api.get(`/reports/${id}`), toTicket)
// data = { assignedTo? (a team member's id; null unassigns), status?, comment? }: only what changed is sent
export const updateReport = (id, data) => call(() => mock.updateReport(id, data), () => api.patch(`/reports/${id}`, {
  ...('assignedTo' in data && { assigned_to: data.assignedTo }),
  ...(data.status && { status: data.status }),
  ...(data.comment?.trim() && { comment: data.comment.trim() }),
}), saved)
// data = { reason, assignedTo }. Only owners and admins.
export const reopenReport = (id, data) => call(() => mock.reopenReport(id, data), () => api.post(`/reports/${id}/reopen`, {
  reason: data.reason.trim(), assigned_to: data.assignedTo,
}), saved)
// Who a ticket can be assigned to: active team members who may change reports. [{ id, name, role }]
export const getAssignees = () => call(() => mock.getAssignees(), () => api.get('/reports/assignees'), (d) => d.items)
