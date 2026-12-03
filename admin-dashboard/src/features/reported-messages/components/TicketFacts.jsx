import { reportReason } from '@/config/constants'
import { dateTime } from '@/lib/format'

// Reason, when, model, persona version and assignee.
export default function TicketFacts({ ticket: t }) {
  const rows = [
    ['Reason', reportReason(t.reason)], ['Reported', dateTime(t.reportedAt)], ['Model', t.model], ['Persona', t.persona],
    ['Assigned to', t.assignedTo ? `${t.assignedTo} · since ${dateTime(t.assignedAt)}` : 'nobody yet'],
  ]
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <dl className="space-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-4">
            <dt className="shrink-0 text-slate-500" style={{ width: '8rem' }}>{k}</dt>
            <dd className="min-w-0 break-words font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
