import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import TableFooter from '@/components/ui/TableFooter'
import { compact } from '@/lib/format'
import { amount, symbol } from '@/features/revenue/components/revenueFormat'

const columnsFor = (currency) => [
  { key: 'month', label: 'Month', sortable: true },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => amount(r.netRevenue, currency) },
  { key: 'costs', label: 'Costs', sortable: true, render: (r) => (r.costs ? amount(r.costs, currency) : '—') },
  { key: 'profit', label: 'Profit', sortable: true, render: (r) => (r.profit == null || !(r.netRevenue || r.costs) ? '—' : <span className={r.profit < 0 ? 'text-red-600' : ''}>{amount(r.profit, currency)}</span>) },
]

// The last 12 months: a chart of net revenue and profit, and the table with costs.
export default function MonthlyTrendCard({ rows, currency }) {
  return (
    <Card title={`Last 12 months (${symbol(currency)})`}>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee9f6" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#9aa0b8' }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v) => amount(v, currency)} />
            <Legend formatter={(v) => <span style={{ color: '#6b6e8a', fontSize: 12 }}>{v}</span>} />
            <Bar dataKey="netRevenue" name="Net revenue" fill="#c4b8e6" radius={[3, 3, 0, 0]} />
            <Line dataKey="profit" name="Profit" stroke="#5eb08f" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4">
        <Table columns={columnsFor(currency)} rows={[...rows].reverse()} searchable={false} pageSize={12} />
      </div>
      <TableFooter rows={rows} />
    </Card>
  )
}
