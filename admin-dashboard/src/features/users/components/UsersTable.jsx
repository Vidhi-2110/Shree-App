import { useNavigate } from 'react-router'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import TableFooter from '@/components/ui/TableFooter'
import { words } from '@/lib/adapt'
import { dateOnly, dateTime, num } from '@/lib/format'

const usd = (v) => `$${v.toFixed(4)}`

const columns = [
  { key: 'email', label: 'User' },
  { key: 'signedUp', label: 'Signed up', render: (r) => <span className="whitespace-nowrap">{dateOnly(r.signedUp)}</span> },
  { key: 'lastActive', label: 'Last active', render: (r) => <span className="whitespace-nowrap">{r.lastActive ? dateTime(r.lastActive) : '—'}</span> },
  { key: 'activity', label: 'Activity', render: (r) => words(r.activity) },
  { key: 'plan', label: 'Plan', render: (r) => <Badge tone="blue">{r.plan}</Badge> },
  { key: 'messages', label: 'Messages', render: (r) => num(r.messages) },
  { key: 'inputTokens', label: 'Input tok.', render: (r) => num(r.inputTokens) },
  { key: 'outputTokens', label: 'Output tok.', render: (r) => num(r.outputTokens) },
  { key: 'cost30d', label: 'Cost 30 d', render: (r) => usd(r.cost30d) },
  { key: 'costAll', label: 'Cost all', render: (r) => usd(r.costAll) },
  { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
]

// The users found, with masked emails, in the order the form asked the server for. A row opens the user.
export default function UsersTable({ query }) {
  const navigate = useNavigate()
  const pages = query.data.pages
  const rows = pages.flatMap((p) => p.items)
  const total = pages[0].total
  return (
    <>
      <p className="text-sm text-slate-500">{num(total)} users{query.isFetching && !query.isFetchingNextPage ? ' · updating…' : ''}</p>
      <Card>
        <Table columns={columns} rows={rows} searchable={false} pageSize={rows.length || 1} onRowClick={(r) => navigate(`/users/${r.id}`)} emptyTitle="No users found" />
        <TableFooter rows={rows}>
          {num(rows.length)} of {num(total)} shown · click a row to open the user
          {query.hasNextPage && (
            <Button variant="secondary" className="ml-3" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
              {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
            </Button>
          )}
        </TableFooter>
      </Card>
    </>
  )
}
