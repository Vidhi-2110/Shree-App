import { useAuth } from '@/context/AuthContext'
import { levelOf } from '@/lib/permissions'
import { GradientStat } from '@/features/dashboard/components/GradientStat'

const tail = (series) => series.slice(-14)

// The pastel stat cards. The profit card needs Revenue: view, so it is left out for people without it.
// metric: each card's dark-mode colour; profit is the dark-mode highlight card.
export default function StatCards({ data }) {
  const { user } = useAuth()
  const seesRevenue = levelOf(user, 'revenue') !== 'none'
  const kpi = (title) => data.kpis.find((k) => k.title === title) ?? { value: '—', sub: '' }
  const profit = kpi('Profit this month')

  return (
    <div className={`grid gap-6 sm:grid-cols-2 ${seesRevenue ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
      <GradientStat tone="pink" metric="ai-cost" type="bars" title="AI cost today" value={kpi('AI cost today').value} sub={kpi('AI cost today').sub} data={tail(data.charts.aiCost)} />
      <GradientStat tone="purple" metric="passes" type="area" title="Passes running" value={kpi('Passes running').value} sub={kpi('Passes running').sub} data={tail(data.charts.signups)} />
      <GradientStat tone="sky" metric="ai-cost-per-user" type="line" title="AI cost per active user" value={kpi('AI cost per active user').value} sub={kpi('AI cost per active user').sub} data={tail(data.charts.dau)} />
      {seesRevenue && (
        <GradientStat tone="peach" metric="profit" highlight type="bars" title="Profit this month" value={profit.value} sub={profit.sub} negative={profit.negative} data={tail(data.charts.messages)} />
      )}
    </div>
  )
}
