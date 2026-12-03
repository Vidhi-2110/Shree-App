import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import ExportFooter from '@/components/ui/ExportFooter'
import { dateOnly } from '@/lib/format'

const columns = [
  { key: 'reportedAt', label: 'Reported', sortable: true, render: (r) => <span className="whitespace-nowrap">{dateOnly(r.reportedAt)}</span> },
  { key: 'reason', label: 'Reason', sortable: true, render: (r) => <span className="whitespace-nowrap"><Badge status={r.reason} /></span> },
  { key: 'status', label: 'Status', sortable: true, render: (r) => <span className="whitespace-nowrap"><Badge status={r.status} /></span> },
  { key: 'assignedTo', label: 'Assigned', sortable: true, render: (r) => r.assignedTo ?? '—' },
  { key: 'reopened', label: 'Reopens', sortable: true },
  { key: 'model', label: 'Model', render: (r) => <span className="whitespace-nowrap">{r.model.replace(/^.*:/, '')}</span> },
  { key: 'promptFix', label: 'Fix', render: (r) => (r.promptFix ? 'yes' : '—') },
]

// The tickets: reported, reason, status, assigned to, times reopened, model, prompt fix. A row opens the ticket.
export default function ReportsTable({ rows, onSelect }) {
  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} onRowClick={(r) => onSelect(r.id)} emptyTitle="No reports" />
      <ExportFooter rows={rows} file="reported-messages.csv">{rows.length} rows · click a heading to sort · click a row to open it</ExportFooter>
    </Card>
  )
}
