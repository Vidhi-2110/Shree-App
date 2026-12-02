// Shared chart cards used by Dashboard, AI Usage, AI Cost and Revenue.
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, Legend,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import Card from '../ui/Card.jsx'
import Loader from '../ui/Loader.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import { compact } from '../../utils/format.js'

// Soft pastel colours, the same family as the rest of the dashboard.
export const COLORS = ['#b9aee0', '#e8a3bf', '#9fd4bd', '#f2d894', '#a9c7e8']

function ChartCard({ title, loading, empty, children }) {
  return (
    <Card title={title}>
      {loading ? <Loader /> : empty ? <EmptyState title="No data" /> : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        </div>
      )}
    </Card>
  )
}

// lines: [{ key, label, color? }]
export function LineTrend({ title, data = [], xKey = 'month', lines, loading, format }) {
  return (
    <ChartCard title={title} loading={loading} empty={!data.length}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee9f6" />
        <XAxis dataKey={xKey} />
        <YAxis tickFormatter={compact} />
        <Tooltip formatter={format} />
        {lines.length > 1 && <Legend />}
        {lines.map((l, i) => (
          <Line key={l.key} type="monotone" dataKey={l.key} name={l.label ?? l.key}
            stroke={l.color ?? COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
        ))}
      </LineChart>
    </ChartCard>
  )
}

export function BarBreakdown({ title, data = [], xKey, barKey, label, color = COLORS[0], loading, format }) {
  return (
    <ChartCard title={title} loading={loading} empty={!data.length}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee9f6" />
        <XAxis dataKey={xKey} />
        <YAxis tickFormatter={compact} />
        <Tooltip formatter={format} />
        <Bar dataKey={barKey} name={label ?? barKey} fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartCard>
  )
}

export function Donut({ title, data = [], nameKey, valueKey, loading, format }) {
  return (
    <ChartCard title={title} loading={loading} empty={!data.length}>
      <PieChart>
        <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius={55} outerRadius={85}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={format} />
        <Legend />
      </PieChart>
    </ChartCard>
  )
}
