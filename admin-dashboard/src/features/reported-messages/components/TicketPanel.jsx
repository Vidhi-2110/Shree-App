import { useState } from 'react'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { REPORT_CLOSED, reportStatus } from '@/config/constants'
import { useAssignees } from '@/features/reported-messages/hooks/useAssignees'
import { useTicket } from '@/features/reported-messages/hooks/useTicket'
import TicketFacts from '@/features/reported-messages/components/TicketFacts'
import Quote from '@/features/reported-messages/components/Quote'
import WorkOnIt from '@/features/reported-messages/components/WorkOnIt'
import ResolvedCard from '@/features/reported-messages/components/ResolvedCard'
import TicketHistory from '@/features/reported-messages/components/TicketHistory'

// Beside the list (or on its own, from the emailed link): the ticket (reason, when, model, Shree's message and the
// user's note), the form to work on it, or the Resolved card when it is closed, and the full history.
export default function TicketPanel({ id, canChange, canAssign, onClose }) {
  const query = useTicket(id)
  const { data: assignees = [] } = useAssignees(canChange)
  const [notice, setNotice] = useState('')
  const header = (
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-slate-700">Ticket</h3>
        {query.data && <Badge status={query.data.status}>{reportStatus(query.data.status)}</Badge>}
      </div>
      <button className="text-sm text-indigo-600 underline" onClick={onClose}>Close ✕</button>
    </div>
  )

  if (query.isError && [404, 422].includes(query.error?.status)) {
    return <Card>{header}<EmptyState title="Ticket not found" message="It may have been removed, or the link is wrong." /></Card>
  }

  return (
    <Card>
      {header}
      <QueryBoundary query={query}>
        {(t) => (
          <div className="space-y-4">
            {notice && <p role="status" className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{notice}</p>}
            <TicketFacts ticket={t} />
            <Quote title="Shree's message" text={t.shreeMessage} />
            <Quote title="The user's note" text={t.userNote} />
            {REPORT_CLOSED.includes(t.status) ? (
              <ResolvedCard ticket={t} assignees={assignees} canReopen={canChange && canAssign} onSaved={setNotice} />
            ) : canChange && (
              <div>
                <h4 className="mb-1 text-sm font-semibold text-slate-700">Work on it</h4>
                <WorkOnIt key={`${t.id}-${t.history.length}`} ticket={t} assignees={assignees} canAssign={canAssign} onSaved={setNotice} />
              </div>
            )}
            <TicketHistory history={t.history} />
          </div>
        )}
      </QueryBoundary>
    </Card>
  )
}
