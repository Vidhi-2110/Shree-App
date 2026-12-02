import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Button from '../components/ui/Button.jsx'
import Loader from '../components/ui/Loader.jsx'
import { Chip } from '../components/ui/FilterBar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { DOWNLOAD_REPORTS } from '../config/downloads.js'
import { downloadReport, getDownloadInfo } from '../services/endpoints.js'
import { canAccess } from '../utils/roles.js'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['month', 'This month']]
const shift = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)
const resolve = (range, through) => ({
  today: [through, through], '7d': [shift(through, -6), through], '30d': [shift(through, -29), through], month: [`${through.slice(0, 8)}01`, through],
}[range])

export default function Downloads() {
  const qc = useQueryClient()
  const { user } = useAuth()
  const [market, setMarket] = useState('all')
  const [range, setRange] = useState('30d')
  const [custom, setCustom] = useState({ from: '', to: '' }) // what is typed
  const [applied, setApplied] = useState(null) // { from, to } once Show is pressed
  const [message, setMessage] = useState(null) // { id, ok, text }

  const { data: info, isLoading } = useQuery({ queryKey: ['download-info'], queryFn: getDownloadInfo })
  const get = useMutation({
    mutationFn: ({ id, params }) => downloadReport(id, params),
    onSuccess: (res, { id }) => setMessage({ id, ok: true, text: `Downloaded ${res.rows} rows.` }),
    onError: (e, { id }) => setMessage({ id, ok: false, text: e.message }),
    onSettled: () => { for (const k of ['download-info', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })

  if (isLoading) return <Loader />
  const [from, to] = applied && range === 'custom' ? [applied.from, applied.to] : resolve(range, info.through)
  const reports = DOWNLOAD_REPORTS.filter((r) => canAccess(user, r.access))
  const left = Math.max(0, info.limit - info.used)

  const columns = [
    { key: 'name', label: 'Report', sortable: true },
    {
      key: 'action', label: '',
      render: (r) => (
        <div className="flex items-center justify-end gap-3">
          {message?.id === r.id && <span role={message.ok ? 'status' : 'alert'} className={`text-xs ${message.ok ? 'text-green-600' : 'text-red-600'}`}>{message.text}</span>}
          <Button variant="secondary" disabled={get.isPending || left === 0 || !from || !to} onClick={() => { setMessage(null); get.mutate({ id: r.id, params: { market, from, to } }) }}>
            {get.isPending && get.variables.id === r.id ? 'Preparing…' : 'Download'}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-start gap-x-4 gap-y-2">
        <div className="chip-group">{MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}</div>
        <div className="chip-group">{RANGES.map(([v, l]) => <Chip key={v} active={range === v} onClick={() => setRange(v)}>{l}</Chip>)}</div>
        <form className="flex items-center gap-2 text-sm text-slate-500" onSubmit={(e) => { e.preventDefault(); if (custom.from && custom.to) { setApplied(custom); setRange('custom') } }}>
          or
          <input type="date" aria-label="From" max={info.through} value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="rounded-xl border-0 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm" />
          to
          <input type="date" aria-label="To" max={info.through} value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="rounded-xl border-0 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm" />
          <Button type="submit" variant="secondary" disabled={!custom.from || !custom.to || custom.from > custom.to}>Show</Button>
        </form>
      </div>

      <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
        CSV files (open in Excel). No chat text or full emails. Every download is in the audit log; {info.limit} an hour ({left} left).
      </div>

      <p className="text-xs text-slate-500">For {from} to {to} · {MARKETS.find(([v]) => v === market)[1]} · data runs to {info.through}</p>

      <Card>
        <Table columns={columns} rows={reports} searchable={false} pageSize={50} emptyTitle="No reports for you" />
        <p className="mt-3 text-xs text-slate-500">{reports.length} rows · click a heading to sort</p>
      </Card>
    </div>
  )
}
