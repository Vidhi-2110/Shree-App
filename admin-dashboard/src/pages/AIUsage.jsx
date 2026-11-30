import { useQuery } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import { LineTrend, BarBreakdown } from '../components/charts/charts.jsx'
import { getAIUsage } from '../services/endpoints.js'
import { num } from '../utils/format.js'

const columns = [
  { key: 'user', label: 'User', sortable: true },
  { key: 'requests', label: 'Requests', sortable: true, render: (r) => num(r.requests) },
  { key: 'tokens', label: 'Tokens', sortable: true, render: (r) => num(r.tokens) },
]

export default function AIUsage() {
  const { data, isLoading } = useQuery({ queryKey: ['ai-usage'], queryFn: getAIUsage })

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <LineTrend title="Requests over time" data={data?.trend} loading={isLoading}
          lines={[{ key: 'requests', label: 'Requests' }]} format={num} />
        <LineTrend title="Tokens over time" data={data?.trend} loading={isLoading}
          lines={[{ key: 'tokens', label: 'Tokens', color: '#16a34a' }]} format={num} />
      </div>

      <BarBreakdown title="Requests by model" data={data?.byModel} loading={isLoading}
        xKey="model" barKey="requests" label="Requests" format={num} />

      <Card title="Top users">
        <Table columns={columns} rows={data?.topUsers} loading={isLoading} searchable={false} />
      </Card>
    </div>
  )
}
