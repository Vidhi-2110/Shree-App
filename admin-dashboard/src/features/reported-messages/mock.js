// Mock only: reports as tickets, answered from the shared in-memory database, with the server's rules.
// Who reported it is never returned. The list leaves out Shree's message, the user's note and the history;
// opening one (getReportDetail) returns them and is logged in the audit log.
import { db, mayAssign, me, myId, stamp, ticketScope } from '@/lib/mock/db'
import { addAudit, diff } from '@/lib/mock/audit'
import { REPORT_CLOSED, reportStatus } from '@/config/constants'

const ticketRow = ({ shreeMessage, userNote, history, resolution, ...rest }) => rest // eslint-disable-line no-unused-vars
const nameOf = (id) => db.team.find((m) => m.id === id)?.name
const STATUS_FILTERS = { open: ['assigned', 'in_progress'], resolved: REPORT_CLOSED }

// filters = { market, status (one status, or open | resolved), reason }. A developer sees only their own tickets.
export function getReportedMessages(filters = {}) {
  const items = db.reportedMessages
    .filter((r) => (
      (!filters.market || filters.market === 'all' || r.market.toLowerCase() === filters.market)
      && (!ticketScope() || r.assignedTo === ticketScope())
      && (!filters.reason || r.reason === filters.reason)
      && (!filters.status || (STATUS_FILTERS[filters.status] ?? [filters.status]).includes(r.status))
    ))
    .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt))
    .map(ticketRow)
  return { items, nextCursor: null, total: items.length }
}

export function getReportDetail(id) {
  const r = db.reportedMessages.find((x) => String(x.id) === String(id))
  if (!r) throw Object.assign(new Error('No report with this ID.'), { status: 404 })
  if (ticketScope() && r.assignedTo !== ticketScope()) throw new Error("This ticket isn't assigned to you.")
  addAudit('report.open', { type: 'report', id: r.id })
  return r
}

// data = { assignedTo? (a team member's id), status?, comment? }. Assigning emails the assignee a link (never the message).
// Fixed / Won't fix needs a comment: it becomes the resolution and emails whoever assigned it.
export function updateReport(id, data) {
  const r = db.reportedMessages.find((x) => String(x.id) === String(id))
  const who = me(), at = stamp(), comment = (data.comment ?? '').trim()
  if (REPORT_CLOSED.includes(r.status)) throw new Error('This ticket is closed. Reopen it to change it.')
  if (!mayAssign() && ('assignedTo' in data || data.status === 'new')) throw new Error('Only owners and admins can assign, unassign or reopen a ticket.')
  if (!mayAssign() && r.assignedToId !== myId()) throw new Error("This ticket isn't assigned to you.")
  const closing = REPORT_CLOSED.includes(data.status)
  if (closing && !comment) throw new Error("Add a comment on what was changed, or why it won't be fixed.")
  if (closing && !r.assignedToId && !data.assignedTo) throw new Error('Assign it to someone first.')
  const events = []
  const was = { status: r.status, 'assigned to': r.assignedTo ?? '—' }
  let message = 'Report updated.'
  if ('assignedTo' in data && data.assignedTo !== r.assignedToId) {
    r.assignedToId = data.assignedTo; r.assignedTo = nameOf(data.assignedTo) ?? null; r.assignedAt = data.assignedTo ? at : null
    events.push(r.assignedTo ? `${who} assigned it to ${r.assignedTo}` : `${who} unassigned it`)
    if (r.assignedTo && r.status === 'new') r.status = 'assigned'
    if (r.assignedTo) message = "Report assigned; they've been emailed a link."
  }
  if (data.status && data.status !== r.status) { r.status = data.status; if (!closing) events.push(`${who} moved it to ${reportStatus(data.status)}`) }
  if (closing) {
    r.closed += 1; r.resolution = { status: r.status, by: who, at, text: comment }
    events.push(`${who} closed it as ${reportStatus(r.status)}: ${comment}`)
    message = 'Report closed; whoever assigned it has been emailed.'
  } else if (comment) events.push(`${who} commented: ${comment}`)
  events.forEach((text) => r.history.push({ at, text }))
  addAudit('report.review', { type: 'report', id: r.id }, { changes: diff(was, { status: r.status, 'assigned to': r.assignedTo ?? '—' }), reason: comment })
  return { ticket: r, message }
}

// data = { reason, assignedTo (a team member's id) }. Only owners and admins reopen a ticket.
export function reopenReport(id, data) {
  const r = db.reportedMessages.find((x) => String(x.id) === String(id))
  if (!mayAssign()) throw new Error('Only owners and admins can assign, unassign or reopen a ticket.')
  if (!REPORT_CLOSED.includes(r.status)) throw new Error('Only a closed ticket can be reopened.')
  if ((data.reason?.trim() ?? '').length < 5 || !data.assignedTo) throw new Error('A reason (5 characters or more) and who works on it are required.')
  const was = { status: r.status, 'assigned to': r.assignedTo ?? '—' }
  r.status = 'assigned'; r.reopened += 1; r.assignedToId = data.assignedTo; r.assignedTo = nameOf(data.assignedTo); r.assignedAt = stamp(); r.resolution = null
  r.history.push({ at: stamp(), text: `${me()} reopened it (${data.reason.trim()}) and assigned it to ${r.assignedTo}` })
  addAudit('report.reopen', { type: 'report', id: r.id }, { changes: diff(was, { status: r.status, 'assigned to': r.assignedTo }), reason: data.reason })
  return { ticket: r, message: "Ticket reopened; they've been emailed a link." }
}

// The people a ticket can be assigned to: active people who may change reported messages.
export const getAssignees = () => db.team
  .filter((m) => m.status === 'active' && (m.role === 'owner' || m.permissions.reports === 'change'))
  .map(({ id, name, role }) => ({ id, name, role }))
