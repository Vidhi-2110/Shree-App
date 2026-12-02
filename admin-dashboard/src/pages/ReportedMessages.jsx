import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import Loader from '../components/ui/Loader.jsx'
import { Chip } from '../components/ui/FilterBar.jsx'
import { Select, Textarea } from '../components/ui/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { REPORT_CLOSED, REPORT_STATUSES } from '../config/reports.js'
import { getReportedMessages, getReportDetail, getTeam, reopenReport, updateReport } from '../services/endpoints.js'
import { dateOnly, dateTime } from '../utils/format.js'
import { canAssign as canAssignTickets, canChange as canChangeScreen } from '../utils/roles.js'
import { saveFile, toCsv } from '../utils/file.js'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const STATUS_FILTERS = [
  { value: '', label: 'All statuses' }, { value: 'Open', label: 'Open (not closed)' }, { value: 'Resolved', label: 'Resolved (closed)' },
  ...REPORT_STATUSES,
]

function Facts({ rows }) {
  return (
    <dl className="space-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-4">
          <dt className="shrink-0 text-slate-500" style={{ width: '8rem' }}>{k}</dt>
          <dd className="min-w-0 break-words font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const Quote = ({ title, text }) => (
  <div>
    <h4 className="mb-1 text-sm font-semibold text-slate-700">{title}</h4>
    <p className="rounded-md border-l-4 border-indigo-400 bg-slate-50 px-3 py-2 text-sm">{text || <span className="text-slate-400">(nothing written)</span>}</p>
  </div>
)

function WorkOnIt({ ticket, team, canAssign, onSaved }) {
  const [assignedTo, setAssignedTo] = useState(ticket.assignedTo ?? '')
  const [status, setStatus] = useState(ticket.status)
  const [comment, setComment] = useState('')
  const closing = REPORT_CLOSED.includes(status)

  const save = useMutation({
    mutationFn: () => updateReport(ticket.id, {
      assignedTo: assignedTo || undefined,
      status: status === ticket.status ? undefined : status, // assigning a New ticket moves it to Assigned by itself
      comment,
    }),
    onSuccess: onSaved,
  })

  return (
    <form className="space-y-3 rounded-lg border border-slate-200 p-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          {/* Only owners and admins choose who a ticket is assigned to; everyone else sees it but can't change it. */}
          <Select label="Assigned to" value={assignedTo} disabled={!canAssign} onChange={(e) => setAssignedTo(e.target.value)}
            options={[{ value: '', label: '— nobody —' }, ...(ticket.assignedTo && !team.some((m) => m.name === ticket.assignedTo) ? [{ value: ticket.assignedTo, label: ticket.assignedTo }] : []), ...team.map((m) => ({ value: m.name, label: `${m.name} (${m.role})` }))]} />
          {!canAssign && <p className="mt-1 text-xs text-slate-500">Only owners and admins can change who it is assigned to.</p>}
        </div>
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}
          options={REPORT_STATUSES.filter((s) => s !== 'New' || ticket.status === 'New')} />
      </div>
      <p className="text-xs text-slate-500">
        Assigning emails them a link (never the message). Fixed or Won't fix needs a comment saying what was done; it becomes the
        resolution and emails whoever assigned it.
      </p>
      <Textarea label="Comment (team only): what you did, found or need" rows={3} value={comment} required={closing}
        onChange={(e) => setComment(e.target.value)} />
      {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
      <Button type="submit" disabled={save.isPending}>Save</Button>
    </form>
  )
}

function Ticket({ id, canChange, canAssign, onClose }) {
  const qc = useQueryClient()
  const [reopen, setReopen] = useState(false)
  const [form, setForm] = useState({ reason: '', assignedTo: '' })
  // Opening a ticket is an audit entry, so never refetch in the background; saves update the cache instead.
  const { data: t, isLoading } = useQuery({
    queryKey: ['report', id], queryFn: () => getReportDetail(id), gcTime: 0, refetchOnWindowFocus: false, staleTime: Infinity,
  })
  const { data: team = [] } = useQuery({ queryKey: ['team'], queryFn: getTeam })
  const assignees = team.filter((m) => m.status === 'active' && m.permissions.reports === 'change')

  const refresh = (updated) => {
    qc.setQueryData(['report', id], updated)
    qc.invalidateQueries({ queryKey: ['reported-messages'] })
    qc.invalidateQueries({ queryKey: ['audit-log'] })
  }
  const reopenIt = useMutation({
    mutationFn: () => reopenReport(id, form),
    onSuccess: (u) => { refresh(u); setReopen(false) },
  })

  if (isLoading) return <Card><Loader /></Card>
  const closed = REPORT_CLOSED.includes(t.status)

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-700">Ticket #{t.id}</h3><Badge status={t.status} />
        </div>
        <button className="text-sm text-indigo-600 underline" onClick={onClose}>Close ✕</button>
      </div>
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 p-3">
          <Facts rows={[
            ['Reason', t.reason], ['Reported', dateTime(t.reportedAt)], ['Model', t.model], ['Persona', t.persona],
            ['Assigned to', t.assignedTo ? `${t.assignedTo} · since ${dateTime(t.assignedAt)}` : 'nobody yet'],
            ['Closed', t.closedAt ? dateTime(t.closedAt) : 'not yet'],
          ]} />
        </div>
        <Quote title="Shree's message" text={t.shreeMessage} />
        <Quote title="The user's note" text={t.userNote} />

        {closed ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm">
            <h4 className="mb-1 font-semibold text-green-800">Resolved · {t.status}</h4>
            <p>{t.resolution}</p>
            <p className="mt-1 text-xs text-slate-500">Closed {dateTime(t.closedAt)} · reopened {t.reopened} time{t.reopened === 1 ? '' : 's'}</p>
            {/* Only owners and admins reopen a ticket, and they choose who gets it. The developer then works on it again. */}
            {canChange && canAssign ? (
              <div className="mt-3"><Button variant="secondary" onClick={() => { setForm({ reason: '', assignedTo: t.assignedTo ?? '' }); reopenIt.reset(); setReopen(true) }}>Reopen ticket</Button></div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">Only an owner or admin can reopen this ticket.</p>
            )}
          </div>
        ) : canChange ? (
          <div>
            <h4 className="mb-1 text-sm font-semibold text-slate-700">Work on it</h4>
            <WorkOnIt key={`${t.id}-${t.history.length}`} ticket={t} team={assignees} canAssign={canAssign} onSaved={refresh} />
          </div>
        ) : null}

        <div>
          <h4 className="mb-1 text-sm font-semibold text-slate-700">Full history</h4>
          <ol className="space-y-1.5 text-sm">
            {[...t.history].reverse().map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-32 shrink-0 text-xs text-slate-500">{dateTime(h.at)}</span><span>{h.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <Modal open={reopen} onClose={() => setReopen(false)} title="Reopen ticket">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); reopenIt.mutate() }}>
          <Textarea label="Why is it being reopened? (required)" required rows={3} value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <Select label="Assign to" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
            options={[{ value: '', label: 'Choose…' }, ...(t.assignedTo && !assignees.some((m) => m.name === t.assignedTo) ? [{ value: t.assignedTo, label: t.assignedTo }] : []), ...assignees.map((m) => ({ value: m.name, label: `${m.name} (${m.role})` }))]} />
          {reopenIt.isError && <p role="alert" className="text-sm text-red-600">{reopenIt.error.message}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setReopen(false)}>Cancel</Button>
            <Button type="submit" disabled={reopenIt.isPending || !form.reason.trim() || !form.assignedTo}>Reopen</Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}

export default function ReportedMessages() {
  const { user } = useAuth()
  const canChange = canChangeScreen(user, 'reports') // Reports: change (backend enforces too)
  const canAssign = canAssignTickets(user) // choosing the assignee: owners and admins only
  const [selected, setSelected] = useState(null)
  const [market, setMarket] = useState('all')
  const [status, setStatus] = useState('')
  const params = { market, status: status || undefined }
  const { data, isLoading } = useQuery({
    queryKey: ['reported-messages', params], queryFn: () => getReportedMessages(params), placeholderData: (p) => p,
  })
  const rows = data ?? []

  const columns = [
    { key: 'reportedAt', label: 'Reported', sortable: true, render: (r) => <span className="whitespace-nowrap">{dateOnly(r.reportedAt)}</span> },
    { key: 'reason', label: 'Reason', sortable: true, render: (r) => <span className="whitespace-nowrap"><Badge status={r.reason} /></span> },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <span className="whitespace-nowrap"><Badge status={r.status} /></span> },
    { key: 'assignedTo', label: 'Assigned', sortable: true, render: (r) => r.assignedTo ?? '—' },
    { key: 'reopened', label: 'Reopens', sortable: true },
    { key: 'model', label: 'Model', render: (r) => <span className="whitespace-nowrap">{r.model.replace(/^.*:/, '')}</span> },
    { key: 'promptFix', label: 'Fix', render: (r) => (r.promptFix ? 'yes' : '—') },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-start gap-3">
        <div className="chip-group">{MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}</div>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm">
          {STATUS_FILTERS.map((o) => { const v = typeof o === 'string' ? o : o.value; return <option key={v} value={v}>{typeof o === 'string' ? o : o.label}</option> })}
        </select>
      </div>

      <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
        Each report is a ticket: assign it to a developer, who moves it to In progress and closes it as Fixed or Won't fix with a note.
        Who reported it is never shown.
        {String(user?.role).toLowerCase() === 'developer' && ' You see the tickets assigned to you.'}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <Table columns={columns} rows={rows} loading={isLoading} searchable={false} onRowClick={(r) => setSelected(r.id)} emptyTitle="No reports" />
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>{rows.length} rows · click a heading to sort · click a row to open it</span>
            <Button variant="secondary" onClick={() => saveFile('reported-messages.csv', toCsv(rows))}>Export CSV</Button>
          </div>
        </Card>
        {selected && <Ticket key={selected} id={selected} canChange={canChange} canAssign={canAssign} onClose={() => setSelected(null)} />}
      </div>
    </div>
  )
}
