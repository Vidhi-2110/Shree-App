import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '@/components/ui/Card'
import { dayLabel } from '@/lib/chart'
import { compact, num } from '@/lib/format'

// Input (not cached), cached input and output tokens, stacked, one bar per day.
export default function TokensPerDayCard({ rows }) {
  return (
    <Card title="Tokens per day">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee9f6" vertical={false} />
            <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#9aa0b8' }} tickLine={false} axisLine={false} />
            <Tooltip labelFormatter={dayLabel} formatter={(v) => num(v)} />
            <Legend formatter={(v) => <span style={{ color: '#6b6e8a', fontSize: 12 }}>{v}</span>} />
            <Bar dataKey="uncached" name="Input (not cached)" stackId="t" fill="#b9aee0" />
            <Bar dataKey="cached" name="Cached input" stackId="t" fill="#9fd4bd" />
            <Bar dataKey="output" name="Output" stackId="t" fill="#f2d894" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
