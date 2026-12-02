import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import Card from '../components/ui/Card.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import Table from '../components/ui/Table.jsx'
import Button from '../components/ui/Button.jsx'
import Loader from '../components/ui/Loader.jsx'
import Modal from '../components/ui/Modal.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import { Chip } from '../components/ui/FilterBar.jsx'
import { Input, Select } from '../components/ui/Input.jsx'
import { getRevenue, addCost, deleteCost, setRate } from '../services/endpoints.js'
import { toCsv, saveFile } from '../utils/file.js'
import { useAuth } from '../context/AuthContext.jsx'
import { canChange } from '../utils/roles.js'
import { inr as rupees, compact, num } from '../utils/format.js'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const CATEGORIES = ['people', 'marketing', 'tools', 'other']
const usd = (n) => `$${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
// null means "cannot be worked out" (e.g. no dollar rate), shown as a dash
const inr = (v) => (v == null ? '—' : rupees(v))
const dash = (v, f) => (v ? f(v) : '—')

function ExportFooter({ rows, file, children }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-4 text-xs text-slate-500">
      <span>{children ?? `${rows.length} row${rows.length === 1 ? '' : 's'} · click a heading to sort`}</span>
      <Button variant="secondary" onClick={() => saveFile(file, toCsv(rows))}>Export CSV</Button>
    </div>
  )
}

const monthColumns = [
  { key: 'month', label: 'Month', sortable: true },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => inr(r.netRevenue) },
  { key: 'costs', label: 'Costs', sortable: true, render: (r) => (r.costs == null ? '—' : dash(r.costs, inr)) },
  { key: 'profit', label: 'Profit', sortable: true, render: (r) => (r.profit == null || !(r.netRevenue || r.costs) ? '—' : <span className={r.profit < 0 ? 'text-red-600' : ''}>{inr(r.profit)}</span>) },
]
const storeColumns = [
  { key: 'through', label: 'Through', sortable: true },
  { key: 'passes', label: 'Passes', sortable: true, render: (r) => num(r.passes) },
  { key: 'buyersPaid', label: 'Buyers paid', sortable: true, render: (r) => inr(r.buyersPaid) },
  { key: 'fees', label: 'Fees', sortable: true, render: (r) => inr(r.fees) },
  { key: 'refunds', label: 'Refunds', sortable: true, render: (r) => inr(r.refunds) },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => inr(r.netRevenue) },
]
const planColumns = [
  { key: 'plan', label: 'Plan', sortable: true },
  { key: 'passes', label: 'Passes', sortable: true },
  { key: 'netRevenue', label: 'Net revenue', sortable: true, render: (r) => inr(r.netRevenue) },
  { key: 'aiCost', label: 'AI cost', sortable: true, render: (r) => `${inr(r.aiCost)} (${usd(r.aiCostUsd)})` },
  { key: 'margin', label: 'Margin', sortable: true, render: (r) => (r.margin == null ? '—' : <span className={r.margin < 0 ? 'text-red-600' : ''}>{r.margin}%</span>) },
]

export default function RevenueProfit() {
  const qc = useQueryClient()
  const [market, setMarket] = useState('all')
  const [month, setMonth] = useState('') // '' = latest month
  const [costOpen, setCostOpen] = useState(false)
  const [cost, setCost] = useState({ name: '', category: 'tools', amount: '' })
  const [rateOpen, setRateOpen] = useState(false)
  const [rate, setRateValue] = useState('')
  const [toDelete, setToDelete] = useState(null)

  const params = { market, ...(month && { month }) }
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['revenue', params],
    queryFn: () => getRevenue(params),
    placeholderData: (prev) => prev,
  })
  const { user } = useAuth()
  const canEdit = canChange(user, 'revenue') // Revenue: change (costs and the dollar rate)
  const refresh = () => qc.invalidateQueries({ queryKey: ['revenue'] })

  const costMut = useMutation({
    mutationFn: addCost,
    onSuccess: () => { refresh(); setCostOpen(false); setCost({ name: '', category: 'tools', amount: '' }) },
  })
  const delMut = useMutation({ mutationFn: deleteCost, onSuccess: () => { refresh(); setToDelete(null) } })
  const rateMut = useMutation({ mutationFn: setRate, onSuccess: () => { refresh(); setRateOpen(false); setRateValue('') } })

  if (isLoading) return <Loader />

  const costColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'category', label: 'Category', sortable: true },
    { key: 'amount', label: 'Amount', sortable: true, render: (r) => inr(r.amount) },
    { key: 'by', label: 'By' },
    ...(canEdit ? [{ key: 'del', label: '', render: (r) => <Button variant="secondary" onClick={() => setToDelete(r)}>Delete</Button> }] : []),
  ]
  const rateColumns = [
    { key: 'month', label: 'Month', sortable: true },
    { key: 'rate', label: '₹ / $', sortable: true, render: (r) => r.rate.toFixed(4) },
    { key: 'source', label: 'Source' },
    { key: 'by', label: 'By' },
  ]

  const chartData = [...data.monthRows]
  const cell = (v, cur) => (v == null ? '—' : cur === 'usd' ? usd(v) : inr(v))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="chip-group">
          {MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}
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

      {data.alerts.map((a) => (
        <div key={a.id} role="alert" className={`rounded-lg border px-4 py-3 text-sm ${a.id === 'google' ? 'border-red-200 bg-red-50 text-red-800' : 'border-yellow-200 bg-yellow-50 text-yellow-800'}`}>
          {a.text}
        </div>
      ))}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        {data.kpis.map((k) => <StatCard key={k.title} {...k} />)}
      </div>

      <Card title="From sales to profit">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-2 pr-4 font-medium" />
                <th className="px-4 py-2 text-right font-medium">India ₹</th>
                <th className="px-4 py-2 text-right font-medium">Overseas $</th>
                <th className="py-2 pl-4 text-right font-medium">Total ₹</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.sales.map((r) => (
                <tr key={r.label} className={r.strong ? 'bg-slate-50 font-semibold' : ''}>
                  <td className="py-2 pr-4">{r.label}</td>
                  <td className="px-4 py-2 text-right">{cell(r.india)}</td>
                  <td className="px-4 py-2 text-right">{cell(r.overseas, 'usd')}</td>
                  <td className={`py-2 pl-4 text-right ${r.strong && r.total != null && r.total < 0 ? 'text-red-600' : ''}`}>{inr(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* eslint-disable-next-line no-unused-vars */}
        <ExportFooter rows={data.sales.map(({ strong, ...r }) => r)} file={`sales-to-profit-${data.month}.csv`}>
          {data.salesNote}
        </ExportFooter>
      </Card>

      <Card title="Last 12 months (₹)">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee9f6" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: "#9aa0b8" }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => inr(v)} />
              <Legend formatter={(v) => <span style={{ color: '#6b6e8a', fontSize: 12 }}>{v}</span>} />
              <Bar dataKey="netRevenue" name="Net revenue" fill="#c4b8e6" radius={[3, 3, 0, 0]} />
              <Line dataKey="profit" name="Profit" stroke="#5eb08f" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4">
          <Table columns={monthColumns} rows={[...data.monthRows].reverse()} searchable={false} pageSize={12} />
        </div>
        <ExportFooter rows={data.monthRows} file="revenue-by-month.csv" />
      </Card>

      <Card title="By store and payment">
        <Table columns={storeColumns} rows={data.byStore} searchable={false} />
        <ExportFooter rows={data.byStore} file={`by-store-${data.month}.csv`} />
        <p className="mt-2 text-xs text-slate-500">{data.storeNote}</p>
      </Card>

      <Card title="By plan">
        <Table columns={planColumns} rows={data.byPlan} searchable={false} />
        <ExportFooter rows={data.byPlan} file={`by-plan-${data.month}.csv`} />
      </Card>

      <Card title="Other costs this month">
        {canEdit && <div className="mb-3"><Button onClick={() => setCostOpen(true)}>Add a cost</Button></div>}
        <Table columns={costColumns} rows={data.otherCosts} searchable={false} emptyTitle="No other costs this month" />
        <ExportFooter rows={data.otherCosts} file={`other-costs-${data.month}.csv`} />
      </Card>

      <Card title="Dollar-to-rupee rates">
        {canEdit && <div className="mb-3"><Button onClick={() => setRateOpen(true)}>Set {data.month}'s rate</Button></div>}
        <Table columns={rateColumns} rows={data.rates} searchable={false} />
        <ExportFooter rows={data.rates} file="dollar-rates.csv" />
      </Card>

      <Modal open={costOpen} onClose={() => setCostOpen(false)} title={`Add a cost (${data.month})`}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); costMut.mutate({ ...cost, month: data.month }) }}>
          <Input label="Name" required value={cost.name} onChange={(e) => setCost({ ...cost, name: e.target.value })} />
          <Select label="Category" options={CATEGORIES} value={cost.category} onChange={(e) => setCost({ ...cost, category: e.target.value })} />
          <Input label="Amount (₹)" type="number" min="0" step="0.01" required value={cost.amount}
            onChange={(e) => setCost({ ...cost, amount: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCostOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={costMut.isPending}>Add cost</Button>
          </div>
        </form>
      </Modal>

      <Modal open={rateOpen} onClose={() => setRateOpen(false)} title={`Set ${data.month}'s rate`}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); rateMut.mutate({ month: data.month, rate }) }}>
          <Input label="₹ per $1" type="number" min="1" step="0.0001" required value={rate} onChange={(e) => setRateValue(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={rateMut.isPending}>Save rate</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => delMut.mutate(toDelete.id)}
        loading={delMut.isPending}
        danger
        title="Delete cost"
        message={`Delete "${toDelete?.name}" (${toDelete ? inr(toDelete.amount) : ''})?`}
        confirmLabel="Delete"
      />
    </div>
  )
}
