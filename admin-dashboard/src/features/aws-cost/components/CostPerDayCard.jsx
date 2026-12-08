import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '@/components/ui/Card'
import TableFooter from '@/components/ui/TableFooter'
import { AXIS, GRID, LEGEND } from '@/lib/chart'
import { DEEP_COLORS, SERVICE_COLORS, usd } from '@/features/aws-cost/components/awsFormat'

const deeper = (hex) => DEEP_COLORS[Math.max(0, SERVICE_COLORS.indexOf(hex))]

// The hover card: solid white, one line per service with its own colour (a swatch and the matching text colour).
// Dark mode: the popover colour, and body text beside each swatch (--tip-text).
function CostTip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="border border-tip-line bg-popover px-4 py-3 text-sm shadow-[0_8px_24px_rgba(60,50,120,0.18)] dark:rounded-xl dark:shadow-none">
      <p className="mb-1.5 font-bold text-brand-navy">{label}</p>
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={p.dataKey} className="flex items-center gap-2 font-medium" style={{ color: `var(--tip-text, ${deeper(p.color)})` }}>
            <span className="h-2.5 w-2.5 shrink-0" style={{ background: p.color }} />
            {p.name}: {usd(p.value)}
          </li>
        ))}
      </ul>
    </div>
  )
}

// Stacked by service, one bar per day.
export default function CostPerDayCard({ data, env }) {
  const colorOf = (name) => SERVICE_COLORS[data.services.indexOf(name) % SERVICE_COLORS.length]

  return (
    <Card title="Cost per day">
      <p className="-mt-2 mb-2 text-xs text-slate-500">Stacked by service · hover a day for its split</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.daily}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: AXIS }} tickLine={false} axisLine={false} />
            <Tooltip content={<CostTip />} wrapperStyle={{ zIndex: 50 }} />
            <Legend formatter={(v) => <span style={{ color: LEGEND, fontSize: 12 }}>{v}</span>} />
            {data.services.map((n) => <Bar key={n} dataKey={n} stackId="c" fill={colorOf(n)} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TableFooter rows={data.daily}>{data.daily.length} days in {env}</TableFooter>
    </Card>
  )
}
