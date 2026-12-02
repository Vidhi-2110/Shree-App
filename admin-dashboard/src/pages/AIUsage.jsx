import { useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import Card from '../components/ui/Card.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Loader from '../components/ui/Loader.jsx'
import FilterBar, { useFilters } from '../components/ui/FilterBar.jsx'
import { MiniBars, dayLabel } from '../components/charts/mini.jsx'
// import { BarBreakdown, Donut } from '../components/charts/charts.jsx' // used by the hidden "Peak chat hours" and "Usage by AI model" cards
import { getAIUsage } from '../services/endpoints.js'
import { toCsv, saveFile } from '../utils/file.js'
import { num, compact } from '../utils/format.js'

const usd = (v, d = 4) => `$${Number(v).toFixed(d)}`

const purposeColumns = [
  { key: 'name', label: 'Purpose · model', sortable: true },
  { key: 'calls', label: 'Calls', sortable: true, render: (r) => num(r.calls) },
  { key: 'input', label: 'Input', sortable: true, render: (r) => num(r.input) },
  { key: 'cached', label: 'Cached', sortable: true, render: (r) => num(r.cached) },
  { key: 'output', label: 'Output', sortable: true, render: (r) => num(r.output) },
  { key: 'cost', label: 'Cost', sortable: true, render: (r) => usd(r.cost, 2) },
]

const userColumns = [
  { key: 'user', label: 'User', sortable: true },
  { key: 'plan', label: 'Plan', sortable: true, render: (r) => <Badge tone="blue">{r.plan}</Badge> },
  { key: 'input30', label: 'Input 30 d', sortable: true, render: (r) => num(r.input30) },
  { key: 'output30', label: 'Output 30 d', sortable: true, render: (r) => num(r.output30) },
  { key: 'cost30d', label: 'Cost 30 d', sortable: true, render: (r) => usd(r.cost30d) },
  { key: 'inputAll', label: 'Input all', sortable: true, render: (r) => num(r.inputAll) },
  { key: 'outputAll', label: 'Output all', sortable: true, render: (r) => num(r.outputAll) },
  { key: 'costAll', label: 'Cost all', sortable: true, render: (r) => usd(r.costAll) },
]

function ExportFooter({ rows, file }) {
  return (
    <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
      <span>{rows.length} row{rows.length === 1 ? '' : 's'} · click a heading to sort</span>
      <Button variant="secondary" onClick={() => saveFile(file, toCsv(rows))}>Export CSV</Button>
    </div>
  )
}

function Signal({ label, children }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className="font-medium">{children}</span>
    </div>
  )
}

export default function AIUsage() {
  const filters = useFilters()
  const navigate = useNavigate()
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['ai-usage', filters.params],
    queryFn: () => getAIUsage(filters.params),
    placeholderData: (prev) => prev,
  })

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} busy={isFetching && !isLoading} />

      {isLoading ? <Loader /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {data.kpis.map((k) => <StatCard key={k.title} {...k} />)}
          </div>

          <Card title="Since launch (all time)">
            <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
              {data.allTime.map((a) => (
                <div key={a.label}>
                  <p className="text-xs text-slate-500">{a.label}</p>
                  <p className="mt-0.5 text-lg font-semibold">{a.value}</p>
                  {a.hint && <p className="text-xs text-slate-400">{a.hint}</p>}
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card title="Tokens per day">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.tokensPerDay}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee9f6" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                      <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: "#9aa0b8" }} tickLine={false} axisLine={false} />
                      <Tooltip labelFormatter={dayLabel} formatter={(v) => num(v)} />
                      <Legend formatter={(v) => <span style={{ color: '#6b6e8a', fontSize: 12 }}>{v}</span>} />
                      <Bar dataKey="uncached" name="Input (not cached)" stackId="t" fill="#b9aee0" />
                      <Bar dataKey="cached" name="Cached input" stackId="t" fill="#9fd4bd" />
                      <Bar dataKey="output" name="Output" stackId="t" fill="#f2d894" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
            <Card title="Quality signals">
              <div className="divide-y divide-slate-100">
                <Signal label="Replies">{num(data.quality.replies)}</Signal>
                <Signal label="Fallback model used">{data.quality.fallbackPct}%</Signal>
                <Signal label="Errors">{data.quality.errorPct}%</Signal>
                <Signal label="Replies cut at the length cap">{data.quality.cutoffPct}%</Signal>
                <Signal label={`Alarm: p95 over ${data.quality.alarmThreshold} s`}>
                  <Badge tone={data.quality.alarmOn ? 'red' : 'green'}>{data.quality.alarmOn ? 'on' : 'off'}</Badge>
                </Signal>
              </div>
            </Card>
          </div>

          <MiniBars title="Cost per day ($)" data={data.costPerDay} format={(v) => `$${v}`} height="h-56" />

          <Card title="Cost by purpose and model">
            <Table columns={purposeColumns} rows={data.costByPurpose} searchable={false} />
            <ExportFooter rows={data.costByPurpose} file="cost-by-purpose.csv" />
          </Card>

          {/* Hidden for now: "Peak chat hours" and "Usage by AI model". Uncomment this block and the import at the top to bring them back.
          <div className="grid gap-4 lg:grid-cols-2">
            <BarBreakdown title="Peak chat hours (messages by hour of day)" data={data.peakHours}
              xKey="hour" barKey="messages" label="Messages" format={num} />
            <Donut title="Usage by AI model (messages today)" data={data.byModel}
              nameKey="model" valueKey="messages" format={num} />
          </div>
          */}

          <Card title="Heaviest users: top 20 by cost (for fair use and plans)">
            <Table columns={userColumns} rows={data.heaviestUsers} searchable={false} pageSize={20} onRowClick={(r) => navigate(`/users/${r.id}`)} />
            <ExportFooter rows={data.heaviestUsers} file="heaviest-users.csv" />
          </Card>
        </>
      )}
    </div>
  )
}
