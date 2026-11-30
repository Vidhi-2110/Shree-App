import { useQuery } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Loader from '../components/ui/Loader.jsx'
import { LineTrend, BarBreakdown, Donut } from '../components/charts/charts.jsx'
import { getAICost } from '../services/endpoints.js'
import { inr } from '../utils/format.js'

function BudgetCard({ budget }) {
  const pct = Math.round((budget.spent / budget.monthly) * 100)
  const over = pct >= 100
  const warn = pct >= 80
  const bar = over ? 'bg-red-500' : warn ? 'bg-yellow-500' : 'bg-green-500'

  return (
    <Card title="Monthly budget">
      <div className="flex items-end justify-between text-sm">
        <span className="text-2xl font-semibold">{inr(budget.spent)}</span>
        <span className="text-slate-500">of {inr(budget.monthly)} ({pct}%)</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full ${bar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      {warn && (
        <p
          role="alert"
          className={`mt-3 rounded-md px-3 py-2 text-sm ${over ? 'bg-red-50 text-red-700' : 'bg-yellow-50 text-yellow-800'}`}
        >
          {over
            ? `Over budget: spend is ${pct}% of the monthly limit.`
            : `Budget alert: ${pct}% of the monthly limit is used.`}
        </p>
      )}
    </Card>
  )
}

export default function AICost() {
  const { data, isLoading } = useQuery({ queryKey: ['ai-cost'], queryFn: getAICost })

  return (
    <div className="space-y-6">
      {isLoading ? <Loader /> : <BudgetCard budget={data.budget} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <BarBreakdown title="Cost per model" data={data?.byModel} loading={isLoading}
          xKey="model" barKey="cost" label="Cost" color="#ef4444" format={inr} />
        <Donut title="Cost per provider" data={data?.byProvider} loading={isLoading}
          nameKey="provider" valueKey="cost" format={inr} />
      </div>

      <LineTrend title="Daily spend" data={data?.daily} xKey="day" loading={isLoading}
        lines={[{ key: 'cost', label: 'Cost', color: '#ef4444' }]} format={inr} />
    </div>
  )
}
