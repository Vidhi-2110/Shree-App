import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import { num } from '@/lib/format'

const pct = (v) => (v == null ? '—' : `${v.toFixed(1)}%`)
// A soft coloured pill with the percentage, then how many people that is: "41.2% (486)". [light background, light text, dark colour]
const PILLS = {
  day1: ['#e5def5', '#6b58b0', 'var(--color-data-lavender)'],
  day7: ['#f8dbe7', '#c3567f', 'var(--color-data-pink)'],
  day30: ['#d7efe4', '#2f8a63', 'var(--color-data-mint)'],
}
const back = (r, k) => (r[k] == null ? '—' : (
  <span className="flex items-center gap-2">
    <span className="tint rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ '--tint-bg': PILLS[k][0], '--tint-fg': PILLS[k][1], '--tone': PILLS[k][2] }}>{pct(r[k])}</span>
    <span className="text-slate-600">({num(Math.round((r.users * r[k]) / 100))})</span>
  </span>
))

const columns = [
  { key: 'week', label: 'Week' },
  { key: 'users', label: 'Users', sortable: true, render: (r) => num(r.users) },
  { key: 'day1', label: 'Day 1', sortable: true, render: (r) => back(r, 'day1') },
  { key: 'day7', label: 'Day 7', sortable: true, render: (r) => back(r, 'day7') },
  { key: 'day30', label: 'Day 30', sortable: true, render: (r) => back(r, 'day30') },
]

// Users by sign-up week and how many came back on day 1, 7 and 30.
export default function RetentionCard({ rows }) {
  return (
    <Card title="Retention by sign-up week" subtitle="Users and how many came back on day 1, 7 and 30">
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No sign-ups in these dates" />
      <p className="mt-3 text-xs text-slate-500">{rows.length} rows · click a heading to sort</p>
    </Card>
  )
}
