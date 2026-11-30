import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import Table from '../components/ui/Table.jsx'
import Loader from '../components/ui/Loader.jsx'
import { LineTrend } from '../components/charts/charts.jsx'
import { getRevenue } from '../services/endpoints.js'
import { inr } from '../utils/format.js'

const columns = [
  { key: 'month', label: 'Month' },
  { key: 'revenue', label: 'Revenue', sortable: true, render: (r) => inr(r.revenue) },
  { key: 'cost', label: 'AI cost', sortable: true, render: (r) => inr(r.cost) },
  { key: 'profit', label: 'Profit', sortable: true, render: (r) => inr(r.profit) },
  { key: 'margin', label: 'Margin', sortable: true, render: (r) => `${r.margin}%` },
]

export default function RevenueProfit() {
  const { data, isLoading } = useQuery({ queryKey: ['revenue'], queryFn: getRevenue })

  const { rows, totals } = useMemo(() => {
    const list = (data ?? []).map((r) => ({ ...r, margin: Math.round((r.profit / r.revenue) * 1000) / 10 }))
    const sum = (k) => list.reduce((s, r) => s + r[k], 0)
    const revenue = sum('revenue'), cost = sum('cost'), profit = sum('profit')
    return { rows: list, totals: { revenue, cost, profit, margin: revenue ? Math.round((profit / revenue) * 1000) / 10 : 0 } }
  }, [data])

  if (isLoading) return <Loader />

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total revenue" value={inr(totals.revenue)} />
        <StatCard title="Total AI cost" value={inr(totals.cost)} />
        <StatCard title="Total profit" value={inr(totals.profit)} />
        <StatCard title="Profit margin" value={`${totals.margin}%`} />
      </div>

      <LineTrend
        title="Revenue vs cost"
        data={rows}
        lines={[
          { key: 'revenue', label: 'Revenue' },
          { key: 'cost', label: 'AI cost' },
          { key: 'profit', label: 'Profit', color: '#16a34a' },
        ]}
        format={inr}
      />

      <Card title="Monthly breakdown">
        <Table columns={columns} rows={rows} searchable={false} />
      </Card>
    </div>
  )
}
