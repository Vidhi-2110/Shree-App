import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Button from '../components/ui/Button.jsx'
import { Input, Select } from '../components/ui/Input.jsx'
import { AUDIT_ACTIONS, auditLabel } from '../config/audit.js'
import { getAuditLog, getTeam } from '../services/endpoints.js'
import { dateTime } from '../utils/format.js'

const noFilters = { who: '', action: '', from: '', to: '' }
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

export default function AuditLog() {
  const [filters, setFilters] = useState(noFilters)
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })

  const { data: team } = useQuery({ queryKey: ['team'], queryFn: getTeam })
  const { data, isLoading } = useQuery({ queryKey: ['audit-log', filters], queryFn: () => getAuditLog(filters) })
  const rows = (data ?? []).map((e) => ({ ...e, actionLabel: auditLabel(e.action) })) // newest first from the server

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Every sign-in, change and download, newest first. Nobody can edit or delete it.</p>

      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <Select label="Who" value={filters.who} onChange={set('who')}
            options={[{ value: '', label: 'Everyone' }, ...[...new Set([...(team ?? []).map((m) => m.name), ...rows.map((r) => r.who)])]]} />
          <Select label="Action" value={filters.action} onChange={set('action')} options={[{ value: '', label: 'All actions' }, ...AUDIT_ACTIONS]} />
          <Input label="From" type="date" value={filters.from} onChange={set('from')} />
          <Input label="To" type="date" value={filters.to} onChange={set('to')} />
          <Button variant="secondary" onClick={() => setFilters(noFilters)}>Clear filters</Button>
        </div>
      </Card>

      <Card>
        <Table columns={columns} rows={rows} loading={isLoading} searchable={false} pageSize={25} emptyTitle="No activity found" />
        <p className="mt-3 text-xs text-slate-500">{rows.length} entries · click a heading to sort</p>
      </Card>
    </div>
  )
}
