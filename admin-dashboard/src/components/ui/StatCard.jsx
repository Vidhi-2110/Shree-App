import Card from './Card.jsx'

// change: percent number (e.g. 4.2 or -1.5). Positive = ▲ green, negative = ▼ red.
// Pass invertChange for metrics where down is good (e.g. cost).
export default function StatCard({ title, value, change, invertChange = false }) {
  const hasChange = typeof change === 'number'
  const up = change > 0
  const good = invertChange ? !up : up
  const tone = change === 0 ? 'text-slate-500' : good ? 'text-green-600' : 'text-red-600'

  return (
    <Card>
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hasChange && (
        <p className={`mt-1 text-xs font-medium ${tone}`}>
          {change === 0 ? '–' : up ? '▲' : '▼'} {Math.abs(change)}%
        </p>
      )}
    </Card>
  )
}
