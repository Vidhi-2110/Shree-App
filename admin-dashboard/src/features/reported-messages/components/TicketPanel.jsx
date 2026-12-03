import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { REPORT_CLOSED } from '@/config/constants'
import { useAssignees } from '@/features/reported-messages/hooks/useAssignees'
import { useTicket } from '@/features/reported-messages/hooks/useTicket'
import TicketFacts from '@/features/reported-messages/components/TicketFacts'
import Quote from '@/features/reported-messages/components/Quote'
import WorkOnIt from '@/features/reported-messages/components/WorkOnIt'
import ResolvedCard from '@/features/reported-messages/components/ResolvedCard'
import TicketHistory from '@/features/reported-messages/components/TicketHistory'

// Beside the list: the ticket (reason, when, model, Shree's message and the user's note), the form to work on it,
// or the Resolved card when it is closed, and the full history.
export default function TicketPanel({ id, canChange, canAssign, onClose }) {
  const query = useTicket(id)
  const { data: assignees = [] } = useAssignees()

  return (
    <Card>
      <QueryBoundary query={query}>
        {(t) => (
          <>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-700">Ticket #{t.id}</h3><Badge status={t.status} />
              </div>
              <button className="text-sm text-indigo-600 underline" onClick={onClose}>Close ✕</button>
            </div>
            <div className="space-y-4">
              <TicketFacts ticket={t} />
              <Quote title="Shree's message" text={t.shreeMessage} />
              <Quote title="The user's note" text={t.userNote} />
              {REPORT_CLOSED.includes(t.status) ? (
                <ResolvedCard ticket={t} assignees={assignees} canReopen={canChange && canAssign} />
              ) : canChange && (
                <div>
                  <h4 className="mb-1 text-sm font-semibold text-slate-700">Work on it</h4>
                  <WorkOnIt key={`${t.id}-${t.history.length}`} ticket={t} assignees={assignees} canAssign={canAssign} />
                </div>
              )}
              <TicketHistory history={t.history} />
            </div>
          </>
        )}
      </QueryBoundary>
    </Card>
  )
}
