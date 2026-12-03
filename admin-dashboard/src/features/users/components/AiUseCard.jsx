import { useState } from 'react'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import ExportFooter from '@/components/ui/ExportFooter'
import { Chip } from '@/components/ui/FilterBar'
import { MiniBars } from '@/components/charts/mini'
import { num } from '@/lib/format'

const usd = (v) => `$${Number(v).toFixed(4)}`
const PERIODS = [['today', 'Today', 1], ['week', '7 days', 7], ['month', '30 days', 30], ['all', 'All time', 90]]

const columns = [
  { key: 'purpose', label: 'Purpose' },
  { key: 'calls', label: 'Calls', render: (r) => num(r.calls) },
  { key: 'input', label: 'Input tokens', render: (r) => num(r.input) },
  { key: 'output', label: 'Output tokens', render: (r) => num(r.output) },
  { key: 'cost', label: 'Cost', render: (r) => usd(r.cost) },
]

// Today, 7 days, 30 days or all time: a cost-per-day chart and chat / memory / total rows (calls, tokens, cost).
export default function AiUseCard({ user }) {
  const [period, setPeriod] = useState('month')
  const [, label, days] = PERIODS.find(([k]) => k === period)
  const rows = user.ai.periods[period]

  return (
    <Card title="AI use and cost to us">
      <div className="chip-group mb-3">
        {PERIODS.map(([k, l]) => <Chip key={k} active={period === k} onClick={() => setPeriod(k)}>{l}</Chip>)}
      </div>
      <MiniBars title={`Cost per day · ${label}`} data={user.ai.daily.slice(-days)} format={usd} height="h-36" />
      <div className="mt-4">
        <Table columns={columns} rows={rows.map((r) => ({ ...r, id: r.purpose }))} searchable={false} emptyTitle="No AI use" />
      </div>
      <ExportFooter rows={rows} file={`ai-use-${period}-${user.id}.csv`} />
    </Card>
  )
}
