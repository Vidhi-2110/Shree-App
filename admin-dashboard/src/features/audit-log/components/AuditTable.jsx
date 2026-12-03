import { Link } from 'react-router'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Button from '@/components/ui/Button'
import { auditLabel } from '@/config/audit'
import { dateTime } from '@/lib/format'

const shortId = (id) => (String(id).length > 12 ? `${String(id).slice(0, 8)}…` : String(id))

// "report 1f3a…", "plan 3", "user 4164c77d…" (a user links to their page, a ticket to the ticket).
function Target({ t }) {
  const label = `${(t.type ?? '').replace(/_/g, ' ')} ${shortId(t.id ?? '')}`.trim()
  const to = t.userId ? `/users/${t.userId}` : t.type === 'report' && t.id ? `/reported-messages/${t.id}` : null
  return to
    ? <Link to={to} className="whitespace-nowrap text-indigo-600 underline" title={String(t.id)}>{label}</Link>
    : <span className="whitespace-nowrap" title={String(t.id ?? '')}>{label}</span>
}

const columns = [
  { key: 'at', label: 'When', render: (r) => <span className="whitespace-nowrap">{dateTime(r.at)}</span> },
  { key: 'who', label: 'Who' },
  { key: 'action', label: 'Action', render: (r) => <span className="whitespace-nowrap" title={r.action}>{auditLabel(r.action)}</span> },
  { key: 'target', label: 'Target', render: (r) => <Target t={r.target} /> },
  {
    key: 'changes', label: 'What changed',
    render: (r) => (r.changes.length ? (
      <ul className="space-y-0.5 text-xs">
        {r.changes.map((c) => (
          <li key={c.field}><span className="text-slate-500">{c.field}:</span> {c.before === '—' ? '' : <><span className="text-slate-500">{String(c.before)}</span> → </>}<span className="font-medium">{String(c.after)}</span></li>
        ))}
      </ul>
    ) : null),
  },
  { key: 'reason', label: 'Reason', render: (r) => <span className="text-sm">{r.reason}</span> },
  { key: 'ip', label: 'IP', render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{r.ip}</span> },
]

// Every entry, newest first: when, who, what, target, what changed, why, from which IP.
export default function AuditTable({ query }) {
  const rows = query.data.pages.flatMap((p) => p.items)
  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} pageSize={rows.length || 1} emptyTitle="No activity found" />
      <p className="mt-3 text-xs text-slate-500">
        {rows.length} entries
        {query.hasNextPage && (
          <Button variant="secondary" className="ml-3" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        )}
      </p>
    </Card>
  )
}
