import { useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import StatCard from '../components/ui/StatCard.jsx'
import Card from '../components/ui/Card.jsx'
import Loader from '../components/ui/Loader.jsx'
import Button from '../components/ui/Button.jsx'
import Table from '../components/ui/Table.jsx'
import FilterBar, { useFilters } from '../components/ui/FilterBar.jsx'
import { MiniBars, Segments } from '../components/charts/mini.jsx'
import { getDashboard } from '../services/endpoints.js'
import { toCsv, saveFile } from '../utils/file.js'
import { num } from '../utils/format.js'
import { useAuth } from '../context/AuthContext.jsx'
import { levelOf } from '../utils/roles.js'

const pct = (v) => (v == null ? '—' : `${v.toFixed(1)}%`)
// "41.2% (486)": the share of that week's sign-ups who came back, and how many people that is.
const back = (r, k) => (r[k] == null ? '—' : `${pct(r[k])} (${num(Math.round((r.users * r[k]) / 100))})`)
const retentionColumns = [
  { key: 'week', label: 'Week' },
  { key: 'users', label: 'Users', sortable: true, render: (r) => num(r.users) },
  { key: 'day1', label: 'Day 1', sortable: true, render: (r) => back(r, 'day1') },
  { key: 'day7', label: 'Day 7', sortable: true, render: (r) => back(r, 'day7') },
  { key: 'day30', label: 'Day 30', sortable: true, render: (r) => back(r, 'day30') },
]

export default function Dashboard() {
  const filters = useFilters()
  const navigate = useNavigate()
  const { user } = useAuth()
  const seesRevenue = levelOf(user, 'revenue') !== 'none' // the profit tile needs Revenue: view
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['dashboard', filters.params],
    queryFn: () => getDashboard(filters.params),
    placeholderData: (prev) => prev, // keep the old numbers on screen while filters reload
  })

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} busy={isFetching && !isLoading} />

      {isLoading ? <Loader /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {data.kpis.filter((k) => seesRevenue || k.title !== 'Profit this month').map((k) => <StatCard key={k.title} {...k} />)}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MiniBars title="Daily active users" data={data.charts.dau} />
            <MiniBars title="Messages per day" data={data.charts.messages} />
            <MiniBars title="Sign-ups per day" data={data.charts.signups} />
            <MiniBars title="AI cost per day ($)" data={data.charts.aiCost} format={(v) => `$${v}`} />
          </div>

          <Card title="Users by last message">
            <p className="mb-3 text-xs text-slate-500">As of now (not the dates above). Click a group to see its users.</p>
            <Segments items={data.lastMessage}
              onSelect={(g) => navigate(`/users?group=${encodeURIComponent(g.group)}${filters.market !== 'all' ? `&market=${filters.market}` : ''}`)} />
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card title="Retention by sign-up week">
                <Table columns={retentionColumns} rows={data.retention} searchable={false} />
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>{data.retention.length} rows · click a heading to sort</span>
                  <Button variant="secondary" onClick={() => saveFile('retention.csv', toCsv(data.retention))}>Export CSV</Button>
                </div>
              </Card>
            </div>
            <Card title="Splits">
              <div className="space-y-5">
                {Object.entries(data.splits).map(([name, items]) => (
                  <div key={name}>
                    <p className="mb-1.5 text-sm font-medium text-slate-700">{name}</p>
                    <Segments items={items} suffix="%" />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
