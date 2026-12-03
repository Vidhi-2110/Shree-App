import Card from '@/components/ui/Card'

// Totals since launch: tokens, total AI cost, average per user, and the cost of accounts since deleted.
export default function SinceLaunchCard({ items }) {
  return (
    <Card title="Since launch (all time)">
      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {items.map((a) => (
          <div key={a.label}>
            <p className="text-xs text-slate-500">{a.label}</p>
            <p className="mt-0.5 text-lg font-semibold">{a.value}</p>
            {a.hint && <p className="text-xs text-slate-400">{a.hint}</p>}
          </div>
        ))}
      </div>
    </Card>
  )
}
