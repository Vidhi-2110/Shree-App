import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import { SERVICE_COLORS, usd } from '@/features/aws-cost/components/awsFormat'

// Each service: what it runs, month to date, last month, the change and its share.
export default function CostByServiceCard({ data }) {
  const colorOf = (name) => SERVICE_COLORS[data.services.indexOf(name) % SERVICE_COLORS.length]
  const columns = [
    {
      key: 'service', label: 'Service', sortable: true,
      render: (r) => (
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: colorOf(r.service) }} />{r.service}
        </span>
      ),
    },
    { key: 'runs', label: 'What it runs' },
    { key: 'mtd', label: 'Month to date', sortable: true, render: (r) => usd(r.mtd) },
    { key: 'lastMonth', label: 'Last month', sortable: true, render: (r) => (r.lastMonth == null ? '—' : usd(r.lastMonth)) },
    {
      key: 'change', label: 'Change', sortable: true,
      render: (r) => (r.change == null ? '—' : <Badge tone={r.change > 0 ? 'yellow' : 'green'}>{r.change > 0 ? '+' : ''}{r.change}%</Badge>),
    },
    { key: 'share', label: 'Share', sortable: true, render: (r) => `${r.share}%` },
  ]

  return (
    <Card title="By service">
      <Table columns={columns} rows={data.byService} searchable={false} emptyTitle="No AWS costs in this month" />
      <p className="mt-3 text-xs text-slate-500">Change: this month at today&apos;s pace against the whole of last month.</p>
    </Card>
  )
}
