import { omit } from '@/lib/file'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import ExportFooter from '@/components/ui/ExportFooter'
import { num } from '@/lib/format'
import { shortDateTime } from '@/features/plans/components/planFormat'

const nowrap = (v) => <span className="whitespace-nowrap">{v}</span>

const columns = [
  { key: 'buyer', label: 'Buyer', sortable: true },
  { key: 'plan', label: 'Pass', sortable: true, render: (r) => nowrap(r.plan) },
  { key: 'status', label: 'Status', sortable: true, render: (r) => nowrap(<Badge status={r.status} />) },
  { key: 'starts', label: 'Starts', sortable: true, render: (r) => nowrap(shortDateTime(r.starts)) },
  { key: 'ends', label: 'Ends', sortable: true, render: (r) => nowrap(shortDateTime(r.ends)) },
  { key: 'paidWith', label: 'Paid with', render: (r) => nowrap(r.paidWith) },
  { key: 'paid', label: 'Paid', sortable: true, render: (r) => (r.given ? 'given' : `₹${num(r.paid)}`) },
]

// Every pass: buyer (masked email), plan, status, starts, ends, paid with, paid. A row opens the buyer.
export default function PassesTable({ rows, onSelect }) {
  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} pageSize={50} onRowClick={(r) => onSelect(r.userId)} emptyTitle="No passes" />
      <ExportFooter rows={rows.map((r) => omit(r, ['userId']))} file="passes.csv">{rows.length} rows · click a heading to sort · click a row for the buyer</ExportFooter>
    </Card>
  )
}
