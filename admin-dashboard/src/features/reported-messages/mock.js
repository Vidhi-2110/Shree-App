// Mock only: reports as tickets, answered from the shared in-memory database.
// A report is a ticket. Who reported it is never returned. The list leaves out Shree's message, the user's note and the history;
// opening one (getReportDetail) returns them and is logged in the audit log.
import { db, mayAssign, me, stamp, ticketScope } from '@/lib/mock/db'
import { addAudit, diff } from '@/lib/mock/audit'
import { REPORT_CLOSED, REPORT_OPEN } from '@/config/constants'

const ticketRow = ({ shreeMessage, userNote, history, resolution, persona, ...rest }) => rest // eslint-disable-line no-unused-vars

// filters = { market, mine, status ('Open' | 'Resolved' | one status), reason }
// A developer sees only the tickets assigned to them; owners and admins see all of them.
export function getReportedMessages(filters = {}) {
  return db.reportedMessages
    .filter((r) => (
      (!filters.market || filters.market === 'all' || r.market.toLowerCase() === filters.market)
      && (!ticketScope() || r.assignedTo === ticketScope())
      && (!filters.mine || r.assignedTo === me())
      && (!filters.reason || r.reason === filters.reason)
      && (!filters.status
        || (filters.status === 'Open' ? REPORT_OPEN.includes(r.status) : filters.status === 'Resolved' ? REPORT_CLOSED.includes(r.status) : r.status === filters.status))
    ))
    .map(ticketRow)
}

export function getReportDetail(id) {
  const r = db.reportedMessages.find((x) => x.id === id)
  if (!r || (ticketScope() && r.assignedTo !== ticketScope())) throw new Error('That ticket is not assigned to you.')
  addAudit('open-ticket', { type: 'report', id })
  return r
}

// data = { assignedTo, status, promptFix, comment }. Assigning emails the assignee a link (never the message).
// Fixed / Won't fix needs a comment: it becomes the resolution and emails whoever assigned it.
export function updateReport(id, data) {
  const r = db.reportedMessages.find((x) => x.id === id)
  const who = me(), at = stamp(), comment = (data.comment ?? '').trim()
  const closing = REPORT_CLOSED.includes(data.status)
  if (REPORT_CLOSED.includes(r.status)) throw new Error('This ticket is closed. Reopen it first.')
  if (data.assignedTo && data.assignedTo !== r.assignedTo && !mayAssign()) throw new Error('Only owners and admins can assign a ticket.')
  if (closing && !comment) throw new Error(`${data.status} needs a comment saying what was done.`)
  if (closing && !data.assignedTo && !r.assignedTo) throw new Error('Assign it to someone before closing it.')
  const events = []
  const was = { status: r.status, 'assigned to': r.assignedTo ?? '—', 'prompt fix': r.promptFix ? 'yes' : 'no' }
  if (data.assignedTo && data.assignedTo !== r.assignedTo) {
    r.assignedTo = data.assignedTo; r.assignedAt = at
    events.push(`${who} assigned it to ${data.assignedTo} and emailed them a link`)
    if (r.status === 'New') r.status = 'Assigned'
  }
  if (data.status && data.status !== r.status) { r.status = data.status; events.push(`${who} moved it to ${data.status}`) }
  if (typeof data.promptFix === 'boolean' && data.promptFix !== r.promptFix) {
    r.promptFix = data.promptFix
    events.push(`${who} marked it as ${data.promptFix ? 'needing' : 'not needing'} a prompt fix`)
  }
  if (closing) {
    r.closedAt = at; r.resolution = comment
    events.push(`${who} closed it as ${data.status}: ${comment}`)
  } else if (comment) events.push(`${who} commented: ${comment}`)
  events.forEach((text) => r.history.push({ at, text }))
  addAudit('work-ticket', { type: 'report', id }, { changes: diff(was, { status: r.status, 'assigned to': r.assignedTo ?? '—', 'prompt fix': r.promptFix ? 'yes' : 'no' }), reason: comment })
  return r
}

// data = { reason, assignedTo }. Only owners and admins reopen a ticket.
export function reopenReport(id, data) {
  const r = db.reportedMessages.find((x) => x.id === id)
  if (!REPORT_CLOSED.includes(r.status)) throw new Error('Only a closed ticket can be reopened.')
  if (!data.reason?.trim() || !data.assignedTo) throw new Error('A reason and who to assign it to are required.')
  if (!mayAssign()) throw new Error('Only owners and admins can reopen a ticket.')
  const was = { status: r.status, 'assigned to': r.assignedTo ?? '—' }
  r.status = 'Assigned'; r.reopened += 1; r.assignedTo = data.assignedTo; r.assignedAt = stamp(); r.closedAt = null; r.resolution = null
  r.history.push({ at: stamp(), text: `${me()} reopened it (${data.reason.trim()}) and assigned it to ${data.assignedTo}` })
  addAudit('reopen-ticket', { type: 'report', id }, { changes: diff(was, { status: r.status, 'assigned to': r.assignedTo }), reason: data.reason })
  return r
}

// The people a ticket can be assigned to: active people who may change reported messages.
export const getAssignees = () => db.team
  .filter((m) => m.status === 'active' && m.permissions.reports === 'change')
  .map(({ id, name, role }) => ({ id, name, role }))
