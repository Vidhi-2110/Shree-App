import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import TableFooter from '@/components/ui/TableFooter'
import { shortDateTime } from '@/features/plans/components/planFormat'

const nowrap = (v) => <span className="whitespace-nowrap">{v}</span>

const columns = [
  { key: 'buyer', label: 'Buyer' },
  { key: 'plan', label: 'Pass', render: (r) => nowrap(r.plan) },
  { key: 'status', label: 'State', render: (r) => nowrap(<Badge status={r.status} />) },
  { key: 'starts', label: 'Starts', render: (r) => nowrap(shortDateTime(r.starts)) },
  { key: 'ends', label: 'Ends', render: (r) => nowrap(shortDateTime(r.ends)) },
  { key: 'paidWith', label: 'Paid with', render: (r) => nowrap(r.paidWith) },
  { key: 'paid', label: 'Paid', render: (r) => nowrap(r.paid) },
]

// Every pass, newest first: buyer (masked email), plan, state, starts, ends, paid with, paid. A row opens the buyer.
export default function PassesTable({ query, onSelect }) {
  const rows = query.data.pages.flatMap((p) => p.items)
  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} pageSize={rows.length || 1} onRowClick={(r) => onSelect(r.userId)} emptyTitle="No passes" />
      <TableFooter rows={rows}>
        {rows.length} rows · click a row for the buyer
        {query.hasNextPage && (
          <Button variant="secondary" className="ml-3" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        )}
      </TableFooter>
    </Card>
  )
}
