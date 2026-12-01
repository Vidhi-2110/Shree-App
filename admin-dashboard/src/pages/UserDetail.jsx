import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import Loader from '../components/ui/Loader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { Chip } from '../components/ui/FilterBar.jsx'
import { MiniBars } from '../components/charts/mini.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { Input, Select, Textarea } from '../components/ui/Input.jsx'
import { PLAN_NAMES } from '../config/reports.js'
import { getUser, userAction } from '../services/endpoints.js'
import { toCsv, saveFile } from '../utils/file.js'
import { dateTime, inr, num } from '../utils/format.js'

const usd = (v) => `$${Number(v).toFixed(4)}`
const PERIODS = [['today', 'Today', 1], ['week', '7 days', 7], ['month', '30 days', 30], ['all', 'All time', 90]]
const when = (v) => (v ? dateTime(v) : '—')

function Facts({ rows }) {
  return (
    <dl className="space-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-4">
          <dt className="shrink-0 text-slate-500" style={{ width: "11rem" }}>{k}</dt>
          <dd className="min-w-0 break-all font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function ExportFooter({ rows, file }) {
  return (
    <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
      <span>{rows.length} row{rows.length === 1 ? '' : 's'} · click a heading to sort</span>
      <Button variant="secondary" onClick={() => saveFile(file, toCsv(rows))}>Export CSV</Button>
    </div>
  )
}

export default function UserDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [dialog, setDialog] = useState(null) // { action, title, payload?, danger?, fields? }
  const [reason, setReason] = useState('')
  const [extra, setExtra] = useState({})
  const [confirmText, setConfirmText] = useState('')
  const [period, setPeriod] = useState('month')
  const { user } = useAuth()
  // Backend must enforce these too. Users: change = admin or moderator; Revenue/Plans: change and Change market = admin (owners).
  const role = String(user?.role).toLowerCase()
  const canUsers = ['admin', 'moderator'].includes(role)
  const isOwner = role === 'admin'

  const { data: u, isLoading, isError } = useQuery({ queryKey: ['user', id], queryFn: () => getUser(id), retry: false })

  const run = useMutation({
    mutationFn: ({ action, payload }) => userAction(id, action, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user', id] })
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['audit-log'] })
      close()
    },
  })

  const open = (d, defaults = {}) => { setDialog(d); setReason(''); setConfirmText(''); setExtra(defaults); run.reset() }
  const close = () => setDialog(null)

  if (isLoading) return <Loader />
  if (isError) {
    return (
      <Card>
        <EmptyState title="User not found" message="Check the ID, or go back to the list." />
        <div className="mt-3 text-center"><Link to="/users" className="text-sm text-indigo-600 underline">← All users</Link></div>
      </Card>
    )
  }

  const live = u.planUntil && Date.parse(u.planUntil) > Date.parse('2026-11-30T18:00:00Z')
  const deleted = u.status === 'Deleted'

  const paymentColumns = [
    { key: 'when', label: 'When', sortable: true, render: (r) => dateTime(r.when) },
    { key: 'plan', label: 'Plan' },
    { key: 'paid', label: 'Paid', render: (r) => inr(r.paid) },
    { key: 'through', label: 'Through' },
    {
      key: 'status', label: 'Status',
      render: (r) => (
        <span className="flex flex-wrap items-center gap-1">
          <Badge status={r.status} tone={r.status === 'refunded' ? 'gray' : undefined} />
          {r.status === 'refunded' && r.refundedBy && <span className="text-xs text-slate-500">by {r.refundedBy}</span>}
          {r.test && <Badge tone="yellow">test</Badge>}
        </span>
      ),
    },
    { key: 'time', label: 'Plan time', render: (r) => `${dateTime(r.from)} → ${dateTime(r.to)}` },
    {
      key: 'refund', label: '',
      render: (r) => isOwner && r.status === 'paid' && r.paid > 0 && !r.test && r.through.includes('Razorpay') && (
        <Button variant="danger" onClick={() => open({ action: 'refund', title: `Refund ${inr(r.paid)}`, note: `The whole ${inr(r.paid)} goes back through Razorpay to the original method, and the ${r.plan} pass it bought ends.`, payload: { paymentId: r.id }, danger: true })}>Refund</Button>
      ),
    },
  ]
  const phoneColumns = [
    { key: 'model', label: 'Model' },
    { key: 'platform', label: 'Platform' },
    { key: 'lastSeen', label: 'Last seen', render: (r) => when(r.lastSeen) },
    { key: 'signedIn', label: 'Signed in', render: (r) => <Badge tone={r.signedIn ? 'green' : 'gray'}>{r.signedIn ? 'yes' : 'no'}</Badge> },
  ]
  const aiColumns = [
    { key: 'purpose', label: 'Purpose' },
    { key: 'calls', label: 'Calls', render: (r) => num(r.calls) },
    { key: 'input', label: 'Input tokens', render: (r) => num(r.input) },
    { key: 'output', label: 'Output tokens', render: (r) => num(r.output) },
    { key: 'cost', label: 'Cost', render: (r) => usd(r.cost) },
  ]
  const [, periodLabel, periodDays] = PERIODS.find(([k]) => k === period)
  const aiRows = u.ai.periods[period]
  const aiDaily = u.ai.daily.slice(-periodDays)

  const needsHours = dialog && ['extend', 'complimentary'].includes(dialog.action)
  const submit = (e) => {
    e.preventDefault()
    if (dialog.action === 'delete' && confirmText !== 'DELETE') return
    const payload = { reason, ...dialog.payload, ...extra }
    run.mutate({ action: dialog.action, payload })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{u.email}</h2>
        <div className="flex items-center gap-3">
          <Badge status={u.status} />
          <Link to="/users" className="text-sm text-indigo-600 underline">← All users</Link>
        </div>
      </div>

      {!deleted && canUsers && (
        <div className="flex flex-wrap gap-2">
          {u.status === 'Suspended'
            ? <Button variant="secondary" onClick={() => open({ action: 'reactivate', title: 'Reactivate user' })}>Reactivate</Button>
            : <Button variant="secondary" onClick={() => open({ action: 'suspend', title: 'Suspend user', danger: true })}>Suspend</Button>}
          <Button variant="secondary" onClick={() => open({ action: 'logout', title: 'Log out everywhere' })}>Log out everywhere</Button>
          {isOwner && <Button variant="secondary" onClick={() => open({ action: 'market', title: 'Change market' }, { market: u.market })}>Change market</Button>}
          <Button variant="danger" onClick={() => open({ action: 'delete', title: 'Delete account', note: 'Done the same way as when the user deletes their own account: signed out everywhere, data removed or anonymised.', danger: true })}>Delete account</Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Account">
          <Facts rows={[
            ['Name', u.name], ['Gender', u.gender], ['Signed up', when(u.signedUp)], ['Set up', u.setUp ? 'yes' : 'no'],
            ['Market', `${u.market} · phone ${u.phoneCountry}`], ['Came back after deleting', u.cameBack ? 'yes' : 'no'], ['Terms', `${u.terms} · accepted ${when(u.termsAt)}`],
            ['18+ confirmed', when(u.ageConfirmed)], ['ID', u.id],
          ]} />
        </Card>
        <Card title="Activity and plan">
          <Facts rows={[
            ['Messages', num(u.messages)], ['Last active', when(u.lastActive)], ['Group', u.activity], ['Reports filed', u.reports],
            ['Plan', live ? `${u.plan} until ${dateTime(u.planUntil)}` : u.plan],
            ['Messages left today', `${num(u.messagesLeft)} of ${num(u.messagesLimit)}`],
            ['Purchases', `${u.purchases} · ${inr(u.paidTotal)} paid`],
            ['AI cost', `${usd(u.cost30d)} in 30 days · ${usd(u.costAll)} all time`],
            ['Per message', usd(u.perMessage)], ['Cache hit rate', `${u.cacheHitRate}%`],
          ]} />
        </Card>
      </div>

      <Card title="Payments">
        <Table columns={paymentColumns} rows={u.payments} searchable={false} emptyTitle="No payments" />
        <ExportFooter rows={u.payments} file={`payments-${u.id}.csv`} />
      </Card>

      {!deleted && isOwner && (
        <Card title="Pass actions (reason required, logged)">
          <div className="grid max-w-xl gap-2">
            <Button variant="secondary" disabled={!live} onClick={() => open({ action: 'extend', title: 'Extend the live pass' }, { hours: 24 })}>Extend by … hours</Button>
            <Button variant="secondary" onClick={() => open({ action: 'complimentary', title: 'Give a complimentary pass' }, { plan: 'Plus', hours: 24 })}>Give a complimentary pass</Button>
            <Button variant="danger" disabled={!live} onClick={() => open({ action: 'endPass', title: 'End the live pass', danger: true })}>End the live pass</Button>
          </div>
          <p className="mt-3 text-xs text-slate-500">Refunds go back through Razorpay to the original method (Payments above). Card and UPI details are never stored by us.</p>
        </Card>
      )}

      <Card title="Phones">
        <Table columns={phoneColumns} rows={u.phones.map((p, i) => ({ ...p, id: i }))} searchable={false} emptyTitle="No phones" />
        <ExportFooter rows={u.phones} file={`phones-${u.id}.csv`} />
      </Card>

      <Card title="AI use and cost to us">
        <div className="mb-3 flex flex-wrap gap-2">
          {PERIODS.map(([k, l]) => <Chip key={k} active={period === k} onClick={() => setPeriod(k)}>{l}</Chip>)}
        </div>
        <MiniBars title={`Cost per day · ${periodLabel}`} data={aiDaily} format={usd} height="h-36" />
        <div className="mt-4">
          <Table columns={aiColumns} rows={aiRows.map((r) => ({ ...r, id: r.purpose }))} searchable={false} emptyTitle="No AI use" />
        </div>
        <ExportFooter rows={aiRows} file={`ai-use-${period}-${u.id}.csv`} />
      </Card>

      <Modal open={!!dialog} onClose={close} title={dialog?.title ?? ''}>
        {dialog && (
          <form className="space-y-3" onSubmit={submit}>
            {dialog.action === 'market' && (
              <Select label="Market" options={['India', 'Overseas']} value={extra.market} onChange={(e) => setExtra({ ...extra, market: e.target.value })} />
            )}
            {dialog.action === 'complimentary' && (
              <Select label="Plan" options={PLAN_NAMES.filter((p) => p !== 'Free')} value={extra.plan} onChange={(e) => setExtra({ ...extra, plan: e.target.value })} />
            )}
            {needsHours && (
              <Input label="Hours" type="number" min="1" required value={extra.hours} onChange={(e) => setExtra({ ...extra, hours: e.target.value })} />
            )}
            {dialog.note && <p className="text-sm text-slate-600">{dialog.note}</p>}
            <Textarea label="Reason (required, logged)" required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            {dialog.action === 'delete' && (
              <Input label="Type DELETE to confirm" required value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
            )}
            {run.isError && <p role="alert" className="text-sm text-red-600">{run.error.message}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
              <Button type="submit" variant={dialog.danger ? 'danger' : 'primary'} disabled={run.isPending || !reason.trim() || (dialog.action === 'delete' && confirmText !== 'DELETE')}>Confirm</Button>
            </div>
          </form>
        )}
      </Modal>
      {deleted && <p className="text-sm text-slate-500">This account is deleted, so no further actions are available. <button className="underline" onClick={() => navigate('/users')}>Back to users</button></p>}
    </div>
  )
}
