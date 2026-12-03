import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Button from '@/components/ui/Button'
import { toCsv, saveFile } from '@/lib/file'
import { num } from '@/lib/format'

const pct = (v) => (v == null ? '—' : `${v.toFixed(1)}%`)
// A soft coloured pill with the percentage, then how many people that is: "41.2% (486)".
const PILLS = { day1: ['#e5def5', '#6b58b0'], day7: ['#f8dbe7', '#c3567f'], day30: ['#d7efe4', '#2f8a63'] }
const back = (r, k) => (r[k] == null ? '—' : (
  <span className="flex items-center gap-2">
    <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: PILLS[k][0], color: PILLS[k][1] }}>{pct(r[k])}</span>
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
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>{rows.length} rows · click a heading to sort</span>
        <Button variant="secondary" onClick={() => saveFile('retention.csv', toCsv(rows))}>Export CSV</Button>
      </div>
    </Card>
  )
}
