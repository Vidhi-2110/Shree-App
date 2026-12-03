import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import TableFooter from '@/components/ui/TableFooter'
import { amount, usd } from '@/features/revenue/components/revenueFormat'

const columns = [
  { key: 'plan', label: 'Plan', sortable: true },
  { key: 'passes', label: 'Passes', sortable: true },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => amount(r.netRevenue, r.currency) },
  { key: 'aiCost', label: 'AI cost', sortable: true, render: (r) => (r.currency === 'USD' ? usd(r.aiCostUsd) : `${amount(r.aiCost)} (${usd(r.aiCostUsd)})`) },
  { key: 'margin', label: 'Margin', sortable: true, render: (r) => (r.margin == null ? '—' : <span className={r.margin < 0 ? 'text-red-600' : ''}>{r.margin}%</span>) },
]

// Passes, net revenue, the AI cost of the plan's users, and the margin.
export default function ByPlanCard({ rows }) {
  return (
    <Card title="By plan">
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No plans" />
      <TableFooter rows={rows} />
    </Card>
  )
}
