import { useQuery } from '@tanstack/react-query'
import StatCard from '../components/ui/StatCard.jsx'
import Card from '../components/ui/Card.jsx'
import Loader from '../components/ui/Loader.jsx'
import { LineTrend } from '../components/charts/charts.jsx'
import { getDashboard } from '../services/endpoints.js'
import { dateTime, inr, num } from '../utils/format.js'

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: getDashboard })

  if (isLoading) return <Loader />

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.kpis.map((k) => <StatCard key={k.title} {...k} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <LineTrend
          title="Revenue vs AI cost"
          data={data.trend}
          lines={[{ key: 'revenue', label: 'Revenue' }, { key: 'cost', label: 'AI cost' }]}
          format={inr}
        />
        <LineTrend
          title="AI calls"
          data={data.trend}
          lines={[{ key: 'calls', label: 'Calls' }]}
          format={num}
        />
      </div>

      <Card title="Recent activity">
        <ul className="divide-y divide-slate-100">
          {data.activity.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-4 py-2 text-sm">
              <span>{a.text}</span>
              <span className="shrink-0 text-xs text-slate-500">{dateTime(a.time)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
