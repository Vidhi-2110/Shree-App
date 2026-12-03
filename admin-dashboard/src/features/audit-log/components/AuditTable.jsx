import { Link } from 'react-router'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import { dateTime } from '@/lib/format'

const shortId = (id) => (String(id).length > 12 ? `${String(id).slice(0, 8)}…` : String(id))

// "report #2", "plan 3", "user 4164c77d…" (a user links to their page).
function Target({ t }) {
  const label = `${t.type ?? ''} ${t.type === 'report' ? '#' : ''}${shortId(t.id ?? '')}`.trim()
  return t.userId
    ? <Link to={`/users/${t.userId}`} className="whitespace-nowrap text-indigo-600 underline" title={t.userId}>{label}</Link>
    : <span className="whitespace-nowrap" title={String(t.id ?? '')}>{label}</span>
}

const columns = [
  { key: 'at', label: 'When', sortable: true, render: (r) => <span className="whitespace-nowrap">{dateTime(r.at)}</span> },
  { key: 'who', label: 'Who', sortable: true },
  { key: 'actionLabel', label: 'Action', sortable: true, render: (r) => <span className="whitespace-nowrap">{r.actionLabel}</span> },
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

// Every entry: when, who, what, target, what changed, why, from which IP.
export default function AuditTable({ rows }) {
  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} pageSize={25} emptyTitle="No activity found" />
      <p className="mt-3 text-xs text-slate-500">{rows.length} entries · click a heading to sort</p>
    </Card>
  )
}
