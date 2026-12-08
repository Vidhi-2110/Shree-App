import Card from '@/components/ui/Card'

// change: percent number (e.g. 4.2 or -1.5). Positive = ▲ green, negative = ▼ red.
// Pass invertChange for metrics where down is good (e.g. cost).
// sub: small grey line under the value. negative: shows the value in red.
export default function StatCard({ title, value, change, invertChange = false, sub, negative = false }) {
  const hasChange = typeof change === 'number'
  const up = change > 0
  const good = invertChange ? !up : up
  const tone = change === 0 ? 'text-slate-500' : good ? 'text-green-600' : 'text-red-600'

  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
      <p className={`mt-1 text-2xl font-semibold ${negative ? 'text-red-600' : 'dark:text-night-heading'}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
      {hasChange && (
        <p className={`mt-1 text-xs font-medium ${tone}`}>
          {change === 0 ? '–' : up ? '▲' : '▼'} {Math.abs(change)}%
        </p>
      )}
    </Card>
  )
}
