import { useState } from 'react'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import TableFooter from '@/components/ui/TableFooter'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { Chip } from '@/components/ui/FilterBar'
import { MiniBars } from '@/components/charts/mini'
import { metric } from '@/lib/chart'
import { useUserUsage } from '@/features/users/hooks/useUserUsage'
import { words } from '@/lib/adapt'
import { num } from '@/lib/format'

const usd = (v) => `$${Number(v).toFixed(4)}`
const PERIODS = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['all', 'All time']]

const columns = [
  { key: 'purpose', label: 'Purpose', render: (r) => words(r.purpose) },
  { key: 'calls', label: 'Calls', render: (r) => num(r.calls) },
  { key: 'input', label: 'Input tokens', render: (r) => num(r.input) },
  { key: 'cached', label: 'Of which cached', render: (r) => num(r.cached) },
  { key: 'output', label: 'Output tokens', render: (r) => num(r.output) },
  { key: 'cost', label: 'Cost', render: (r) => usd(r.cost) },
]

// Today, 7 days, 30 days or all time: a cost-per-day chart and chat / memory / total rows (calls, tokens, cost).
export default function AiUseCard({ user }) {
  const [period, setPeriod] = useState('30d')
  const label = PERIODS.find(([k]) => k === period)[1]
  const query = useUserUsage(user.id, period)

  return (
    <Card title="AI use and cost to us">
      <div className="chip-group mb-3">
        {PERIODS.map(([k, l]) => <Chip key={k} active={period === k} onClick={() => setPeriod(k)}>{l}</Chip>)}
      </div>
      <QueryBoundary query={query}>
        {(usage) => (
          <>
            <MiniBars title={`Cost per day · ${label}`} data={usage.daily} color={metric('ai-cost', '#c4b8e6')} format={usd} height="h-36" />
            <div className="mt-4">
              <Table columns={columns} rows={usage.rows.map((r) => ({ ...r, id: r.purpose }))} searchable={false} emptyTitle="No AI use" />
            </div>
            <TableFooter rows={usage.rows} />
          </>
        )}
      </QueryBoundary>
    </Card>
  )
}
