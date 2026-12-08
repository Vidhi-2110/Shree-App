import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import Card from '@/components/ui/Card'
import { DONUT } from '@/features/dashboard/components/palette'

// 43600 -> 43.6k
const thousands = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n))

// The gender split as a donut with the total in the middle and the three shares underneath.
export default function GenderCard({ data }) {
  const gender = data.splits.Gender
  const total = Number(String(data.kpis.find((k) => k.title === 'Total users')?.value ?? 0).replace(/[^\d]/g, ''))

  return (
    <Card title="Gender" subtitle="Share of users">
      <div className="relative h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={gender} dataKey="value" nameKey="label" innerRadius="64%" outerRadius="94%" startAngle={90} endAngle={-270} paddingAngle={0} stroke="none" isAnimationActive={false}>
              {gender.map((g, i) => <Cell key={g.label} fill={DONUT[i % DONUT.length]} />)}
            </Pie>
            <Tooltip formatter={(v, n) => [`${v}%`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-3xl font-extrabold text-brand-navy">{thousands(total)}</p>
          <p className="text-xs text-slate-400">total users</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 divide-x divide-line text-center">
        {gender.map((g, i) => (
          <div key={g.label} className="px-2">
            <p className="text-2xl font-extrabold text-brand-navy">{g.value}<sup className="text-sm">%</sup></p>
            <p className="flex items-center justify-center gap-1 text-xs text-slate-400 dark:text-night-secondary"><span className="h-2 w-2 rounded-full" style={{ background: DONUT[i % DONUT.length] }} />{g.label}</p>
          </div>
        ))}
      </div>
    </Card>
  )
}
