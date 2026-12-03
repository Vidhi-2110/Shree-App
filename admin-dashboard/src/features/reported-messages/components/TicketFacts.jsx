import { dateTime } from '@/lib/format'

// Reason, when, model, persona version, assignee and closed.
export default function TicketFacts({ ticket: t }) {
  const rows = [
    ['Reason', t.reason], ['Reported', dateTime(t.reportedAt)], ['Model', t.model], ['Persona', t.persona],
    ['Assigned to', t.assignedTo ? `${t.assignedTo} · since ${dateTime(t.assignedAt)}` : 'nobody yet'],
    ['Closed', t.closedAt ? dateTime(t.closedAt) : 'not yet'],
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
