import { useNavigate } from 'react-router'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import ExportFooter from '@/components/ui/ExportFooter'
import { dateOnly, dateTime, num } from '@/lib/format'

const usd = (v) => `$${v.toFixed(4)}`

const columns = [
  { key: 'email', label: 'User', sortable: true },
  { key: 'signedUp', label: 'Signed up', sortable: true, render: (r) => <span className="whitespace-nowrap">{dateOnly(r.signedUp)}</span> },
  { key: 'lastActive', label: 'Last active', sortable: true, render: (r) => <span className="whitespace-nowrap">{r.lastActive ? dateTime(r.lastActive) : '—'}</span> },
  { key: 'activity', label: 'Activity', sortable: true },
  { key: 'plan', label: 'Plan', sortable: true, render: (r) => <Badge tone="blue">{r.plan}</Badge> },
  { key: 'messages', label: 'Messages', sortable: true, render: (r) => num(r.messages) },
  { key: 'inputTokens', label: 'Input tok.', sortable: true, render: (r) => num(r.inputTokens) },
  { key: 'outputTokens', label: 'Output tok.', sortable: true, render: (r) => num(r.outputTokens) },
  { key: 'cost30d', label: 'Cost 30 d', sortable: true, render: (r) => usd(r.cost30d) },
  { key: 'costAll', label: 'Cost all', sortable: true, render: (r) => usd(r.costAll) },
  { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge status={r.status} /> },
]

// The users found, with masked emails. A row opens the user.
export default function UsersTable({ rows, updating }) {
  const navigate = useNavigate()
  return (
    <>
      <p className="text-sm text-slate-500">{rows.length} users{updating ? ' · updating…' : ''}</p>
      <Card>
        <Table columns={columns} rows={rows} searchable={false} pageSize={50} onRowClick={(r) => navigate(`/users/${r.id}`)} emptyTitle="No users found" />
        <ExportFooter rows={rows} file="users.csv">{rows.length} rows · click a heading to sort · click a row to open the user</ExportFooter>
      </Card>
    </>
  )
}
