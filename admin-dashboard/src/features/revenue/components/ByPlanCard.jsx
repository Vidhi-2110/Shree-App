import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import ExportFooter from '@/components/ui/ExportFooter'
import { inr, usd } from '@/features/revenue/components/revenueFormat'

const columns = [
  { key: 'plan', label: 'Plan', sortable: true },
  { key: 'passes', label: 'Passes', sortable: true },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => inr(r.netRevenue) },
  { key: 'aiCost', label: 'AI cost', sortable: true, render: (r) => `${inr(r.aiCost)} (${usd(r.aiCostUsd)})` },
  { key: 'margin', label: 'Margin', sortable: true, render: (r) => (r.margin == null ? '—' : <span className={r.margin < 0 ? 'text-red-600' : ''}>{r.margin}%</span>) },
]

// Passes, net revenue, the AI cost of the plan's users, and the margin.
export default function ByPlanCard({ rows, month }) {
  return (
    <Card title="By plan">
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No plans" />
      <ExportFooter rows={rows} file={`by-plan-${month}.csv`} />
    </Card>
  )
}
