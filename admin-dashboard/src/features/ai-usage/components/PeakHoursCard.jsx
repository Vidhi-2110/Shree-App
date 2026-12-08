import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '@/components/ui/Card'
import { compact, num } from '@/lib/format'
import { GRID, metric } from '@/lib/chart'

// Messages by hour of day. (Hidden on the page for now; see AiUsagePage.)
export default function PeakHoursCard({ rows }) {
  return (
    <Card title="Peak chat hours (messages by hour of day)">
      <div className="bars-hover h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
            <XAxis dataKey="hour" />
            <YAxis tickFormatter={compact} />
            <Tooltip formatter={(v) => num(v)} />
            <Bar dataKey="messages" name="Messages" fill={metric('messages', '#b9aee0')} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
