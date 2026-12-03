import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import TableFooter from '@/components/ui/TableFooter'
import { num } from '@/lib/format'
import { amount } from '@/features/revenue/components/revenueFormat'

const columns = [
  { key: 'through', label: 'Through', sortable: true },
  { key: 'passes', label: 'Passes', sortable: true, render: (r) => num(r.passes) },
  { key: 'buyersPaid', label: 'Buyers paid', sortable: true, render: (r) => amount(r.buyersPaid, r.currency) },
  { key: 'fees', label: 'Fees', sortable: true, render: (r) => amount(r.fees, r.currency) },
  { key: 'refunds', label: 'Refunds', sortable: true, render: (r) => amount(r.refunds, r.currency) },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => amount(r.netRevenue, r.currency) },
]

// App Store, Google Play, our checkout (Razorpay) and Razorpay through Google's screen.
export default function ByStoreCard({ rows, note }) {
  return (
    <Card title="By store and payment">
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No sales this month" />
      <TableFooter rows={rows} />
      <p className="mt-2 text-xs text-slate-500">{note}</p>
    </Card>
  )
}
