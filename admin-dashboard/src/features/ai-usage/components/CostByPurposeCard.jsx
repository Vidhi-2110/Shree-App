import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import ExportFooter from '@/components/ui/ExportFooter'
import { num } from '@/lib/format'

const usd = (v) => `$${Number(v).toFixed(2)}`

const columns = [
  { key: 'name', label: 'Purpose · model', sortable: true },
  { key: 'calls', label: 'Calls', sortable: true, render: (r) => num(r.calls) },
  { key: 'input', label: 'Input', sortable: true, render: (r) => num(r.input) },
  { key: 'cached', label: 'Cached', sortable: true, render: (r) => num(r.cached) },
  { key: 'output', label: 'Output', sortable: true, render: (r) => num(r.output) },
  { key: 'cost', label: 'Cost', sortable: true, render: (r) => usd(r.cost) },
]

// Chat, memory work (and fallback): calls, input, cached, output and cost.
export default function CostByPurposeCard({ rows }) {
  return (
    <Card title="Cost by purpose and model">
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No AI calls in these dates" />
      <ExportFooter rows={rows} file="cost-by-purpose.csv" />
    </Card>
  )
}
