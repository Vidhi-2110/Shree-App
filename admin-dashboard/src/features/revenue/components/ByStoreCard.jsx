import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import ExportFooter from '@/components/ui/ExportFooter'
import { num } from '@/lib/format'
import { inr } from '@/features/revenue/components/revenueFormat'

const columns = [
  { key: 'through', label: 'Through', sortable: true },
  { key: 'passes', label: 'Passes', sortable: true, render: (r) => num(r.passes) },
  { key: 'buyersPaid', label: 'Buyers paid', sortable: true, render: (r) => inr(r.buyersPaid) },
  { key: 'fees', label: 'Fees', sortable: true, render: (r) => inr(r.fees) },
  { key: 'refunds', label: 'Refunds', sortable: true, render: (r) => inr(r.refunds) },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => inr(r.netRevenue) },
]

// App Store, Google Play, our checkout (Razorpay) and Razorpay through Google's screen.
export default function ByStoreCard({ rows, note, month }) {
  return (
    <Card title="By store and payment">
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No sales this month" />
      <ExportFooter rows={rows} file={`by-store-${month}.csv`} />
      <p className="mt-2 text-xs text-slate-500">{note}</p>
    </Card>
  )
}
