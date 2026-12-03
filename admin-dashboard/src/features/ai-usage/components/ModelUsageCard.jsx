import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import Card from '@/components/ui/Card'
import { num } from '@/lib/format'

const COLORS = ['#b9aee0', '#e8a3bf', '#9fd4bd', '#f2d894', '#a9c7e8']

// Messages today by AI model. (Hidden on the page for now; see AiUsagePage.)
export default function ModelUsageCard({ rows }) {
  return (
    <Card title="Usage by AI model (messages today)">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="messages" nameKey="model" innerRadius={55} outerRadius={85}>
              {rows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v) => num(v)} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
