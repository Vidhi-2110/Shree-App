import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import Card from '../components/ui/Card.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import Loader from '../components/ui/Loader.jsx'
import { Chip } from '../components/ui/FilterBar.jsx'
import { Input } from '../components/ui/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getAWSCost, updateAWSBudget } from '../services/endpoints.js'
import { toCsv, saveFile } from '../utils/file.js'
import { canChange } from '../utils/roles.js'

const COLORS = ['#a597d3', '#e8a3bf', '#f2d894', '#9fd4bd', '#a9c7e8', '#f0b997', '#c9c0d8', '#b7b2c4']
const ENVS = [['production', 'Production'], ['staging', 'Staging']]
// A deeper shade of each pastel colour above (same order), so coloured text stays readable on white.
const DEEP = ['#7f69c4', '#d4688f', '#b8921f', '#3f9f7c', '#4f89c9', '#d4804c', '#8a7fae', '#8a8699']
const deeper = (hex) => DEEP[Math.max(0, COLORS.indexOf(hex))]

// The hover card: solid white, one line per service with its own colour (a swatch and the matching text colour).
function CostTip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="border border-[#e8e1f3] bg-white px-4 py-3 text-sm shadow-[0_8px_24px_rgba(60,50,120,0.18)]">
      <p className="mb-1.5 font-bold text-brand-navy">{label}</p>
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={p.dataKey} className="flex items-center gap-2 font-medium" style={{ color: deeper(p.color) }}>
            <span className="h-2.5 w-2.5 shrink-0" style={{ background: p.color }} />
            {p.name}: {usd(p.value)}
          </li>
        ))}
      </ul>
    </div>
  )
}

const usd = (v) => `$${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function AWSCost() {
  const qc = useQueryClient()
  const { user } = useAuth()
  const isAdmin = canChange(user, 'settings') // the AWS budget lives in Settings
  const [env, setEnv] = useState('production')
  const [month, setMonth] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ monthly: '', alertPct: '' })

  const params = { env, ...(month && { month }) }
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['aws-cost', params],
    queryFn: () => getAWSCost(params),
    placeholderData: (prev) => prev,
  })
  const save = useMutation({
    mutationFn: (d) => updateAWSBudget(env, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['aws-cost'] }); setOpen(false) },
  })

  if (isLoading) return <Loader />

  const { budget } = data
  const colorOf = (name) => COLORS[data.services.indexOf(name) % COLORS.length]

  const columns = [
    {
      key: 'service', label: 'Service', sortable: true,
      render: (r) => (
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: colorOf(r.service) }} />{r.service}
        </span>
      ),
    },
    { key: 'runs', label: 'What it runs' },
    { key: 'mtd', label: 'Month to date', sortable: true, render: (r) => usd(r.mtd) },
    { key: 'lastMonth', label: 'Last month', sortable: true, render: (r) => (r.lastMonth == null ? '—' : usd(r.lastMonth)) },
    {
      key: 'change', label: 'Change', sortable: true,
      render: (r) => (r.change == null ? '—' : <Badge tone={r.change > 0 ? 'yellow' : 'green'}>{r.change > 0 ? '+' : ''}{r.change}%</Badge>),
    },
    { key: 'share', label: 'Share', sortable: true, render: (r) => `${r.share}%` },
  ]

  const exportRows = data.daily.map(({ day, ...r }) => r) // eslint-disable-line no-unused-vars

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="chip-group">
          {ENVS.map(([v, l]) => <Chip key={v} active={env === v} onClick={() => setEnv(v)}>{l}</Chip>)}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-500">
          Month
          <select value={data.month} onChange={(e) => setMonth(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-slate-700">
            {[...data.months].reverse().map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        {isFetching && <span className="text-xs text-slate-400">Updating…</span>}
      </div>

      {!data.connected && (
        <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          Sample data: AWS isn't connected yet. These figures are made up to show the screen; the real ones will come from AWS Cost Explorer once a day.
        </div>
      )}
      {budget.over && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          The forecast (${budget.forecast.toLocaleString('en-IN')}) is {budget.forecastPct}% of the {env} budget, past the {budget.alertPct}% alert level.
        </div>
      )}
      <p className="text-xs text-slate-500">
        {ENVS.find(([v]) => v === env)[1]} · up to {data.dataThrough} (AWS reports a day late)
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.kpis.map((k) => <StatCard key={k.title} {...k} />)}
      </div>

      <Card title="Cost per day">
        <p className="-mt-2 mb-2 text-xs text-slate-500">Stacked by service · hover a day for its split</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee9f6" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: "#9aa0b8" }} tickLine={false} axisLine={false} />
              <Tooltip content={<CostTip />} wrapperStyle={{ zIndex: 50 }} />
              <Legend formatter={(v) => <span style={{ color: '#6b6e8a', fontSize: 12 }}>{v}</span>} />
              {data.services.map((n) => <Bar key={n} dataKey={n} stackId="c" fill={colorOf(n)} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="secondary" onClick={() => saveFile(`aws-cost-${env}-${data.month}.csv`, toCsv(exportRows))}>Export CSV</Button>
        </div>
      </Card>

      <Card title="By service">
        <Table columns={columns} rows={data.byService} searchable={false} />
        <p className="mt-3 text-xs text-slate-500">Change: this month at today's pace against the whole of last month.</p>
      </Card>

      <Card title="Budget">
        <dl className="grid max-w-md grid-cols-2 gap-y-1 text-sm">
          <dt className="text-slate-500">Monthly budget</dt><dd className="font-medium">{usd(budget.monthly)}</dd>
          <dt className="text-slate-500">Alert at</dt><dd className="font-medium">{budget.alertPct}% of the budget</dd>
          <dt className="text-slate-500">Forecast</dt><dd className="font-medium">{usd(budget.forecast)} · {budget.forecastPct}% of the budget</dd>
        </dl>
        <div className="relative mt-4 h-3 rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${budget.over ? 'bg-red-500' : 'bg-indigo-500'}`}
            style={{ width: `${Math.min(budget.forecastPct, 100)}%` }} />
          <div className="absolute -top-1 h-5 w-0.5 bg-amber-500" style={{ left: `${budget.alertPct}%` }} title={`Alert at ${budget.alertPct}%`} />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Owners will get an email when the forecast passes the alert level, once AWS is connected; until then this screen warns.
        </p>
        {isAdmin && (
          <div className="mt-3">
            <Button onClick={() => { setForm({ monthly: budget.monthly, alertPct: budget.alertPct }); setOpen(true) }}>Change budget</Button>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={`Change ${env} budget`}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(form) }}>
          <Input label="Monthly budget ($)" type="number" min="1" step="1" required value={form.monthly}
            onChange={(e) => setForm({ ...form, monthly: e.target.value })} />
          <Input label="Alert at (% of the budget)" type="number" min="1" max="100" required value={form.alertPct}
            onChange={(e) => setForm({ ...form, alertPct: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>Save budget</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
