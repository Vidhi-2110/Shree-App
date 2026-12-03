import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import TableFooter from '@/components/ui/TableFooter'
import { reportReason, reportStatus } from '@/config/constants'
import { dateOnly } from '@/lib/format'

const nowrap = (v) => <span className="whitespace-nowrap">{v}</span>
const columns = [
  { key: 'reportedAt', label: 'Reported', render: (r) => nowrap(dateOnly(r.reportedAt)) },
  { key: 'reason', label: 'Reason', render: (r) => nowrap(<Badge status={r.reason}>{reportReason(r.reason)}</Badge>) },
  { key: 'status', label: 'Status', render: (r) => nowrap(<Badge status={r.status}>{reportStatus(r.status)}</Badge>) },
  { key: 'assignedTo', label: 'Assigned', render: (r) => r.assignedTo ?? '—' },
  { key: 'reopened', label: 'Reopens' },
  { key: 'model', label: 'Model', render: (r) => nowrap(r.model.replace(/^.*:/, '')) },
]

// The tickets, newest first: reported, reason, status, assigned to, times reopened, model. A row opens the ticket.
export default function ReportsTable({ query, onSelect }) {
  const pages = query.data.pages
  const rows = pages.flatMap((p) => p.items)
  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} pageSize={rows.length || 1} onRowClick={(r) => onSelect(r.id)} emptyTitle="No reports" />
      <TableFooter rows={rows}>
        {rows.length} of {pages[0].total} · click a row to open it
        {query.hasNextPage && (
          <Button variant="secondary" className="ml-3" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        )}
      </TableFooter>
    </Card>
  )
}
