import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import Loader from '../components/ui/Loader.jsx'
import RowMenu from '../components/ui/RowMenu.jsx'
import UserActionDialog from '../components/UserActionDialog.jsx'
import { Chip } from '../components/ui/FilterBar.jsx'
import { Input, Select, Textarea } from '../components/ui/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { PLAN_NAMES, REPLY_MODELS } from '../config/reports.js'
import { changePlan, createPlan, getPasses, getPlans, getUser, planAction, setPlanStores } from '../services/endpoints.js'
import { dateTime, num } from '../utils/format.js'
import { canChange as canChangeScreen } from '../utils/roles.js'
import { saveFile, toCsv } from '../utils/file.js'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const PASS_STATUSES = ['live', 'queued', 'ended', 'ended early', 'refunded']
const any = (label, list) => [{ value: '', label }, ...list]
const short = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const price = (p) => (p.market === 'Overseas' ? `$${p.price}` : `₹${num(p.price)}`)
const lasts = (h) => (!h ? '—' : h < 24 || h % 24 ? `${h} h` : `${h / 24} day${h === 24 ? '' : 's'}`)
const invalidate = (qc, ...keys) => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }))

// ---- Plan form: a new plan (draft) or a new version of one ----
function PlanForm({ plan, onClose }) {
  const qc = useQueryClient()
  const isNew = !plan
  const [f, setF] = useState(() => ({
    name: plan?.name ?? '', market: plan?.market ?? 'India', price: plan?.price ?? '', hours: plan?.hours ?? '',
    messages: plan?.messages ?? '', dailyLimit: plan?.dailyLimit ?? '', model: plan?.model ?? REPLY_MODELS[0],
    benefits: (plan?.benefits ?? []).join('\n'), reason: '',
  }))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const free = plan?.price === 0 && plan?.hours == null

  const save = useMutation({
    mutationFn: () => {
      const data = {
        name: f.name.trim(), price: Number(f.price), hours: free ? null : Number(f.hours), messages: Number(f.messages),
        dailyLimit: f.dailyLimit === '' ? null : Number(f.dailyLimit), model: f.model,
        benefits: f.benefits.split('\n').map((b) => b.trim()).filter(Boolean),
      }
      return isNew ? createPlan({ ...data, market: f.market }) : changePlan(plan.id, { ...data, reason: f.reason })
    },
    onSuccess: () => { invalidate(qc, 'plans', 'audit-log'); onClose() },
  })

  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      {!isNew && <p className="-mt-2 text-xs text-slate-500">Sold in {plan.market === 'both' ? 'both markets' : plan.market}. Buyers keep what they bought.</p>}
      <Input label="Name in the app" required value={f.name} onChange={set('name')} />
      {isNew && <Select label="Market" value={f.market} onChange={set('market')} options={['India', 'Overseas', 'both']} />}
      <Input label={`Price in ${(plan?.market ?? f.market) === 'Overseas' ? '$' : '₹'} (GST included)`} type="number" min="0" step="any" required value={f.price} onChange={set('price')} />
      {!free && <Input label="Lasts (hours)" type="number" min="1" required value={f.hours} onChange={set('hours')} />}
      <Input label="Message limit" type="number" min="1" required value={f.messages} onChange={set('messages')} />
      <Input label="Daily limit (empty = no cap)" type="number" min="1" value={f.dailyLimit} onChange={set('dailyLimit')} />
      <Select label="Reply model (approved list)" value={f.model} onChange={set('model')} options={REPLY_MODELS} />
      <Textarea label="Benefits, one per line (up to 6)" rows={3} value={f.benefits} onChange={set('benefits')} />
      {!isNew && <Textarea label="Reason (5–500 characters, kept in the audit log)" required minLength={5} maxLength={500} rows={2} value={f.reason} onChange={set('reason')} />}
      {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={save.isPending}>{isNew ? 'Create draft' : 'Save new version'}</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}

function StoresForm({ plan, onClose }) {
  const qc = useQueryClient()
  const [f, setF] = useState({ appStore: plan.stores.appStore ?? '', googlePlay: plan.stores.googlePlay ?? '' })
  const save = useMutation({ mutationFn: () => setPlanStores(plan.id, f), onSuccess: () => { invalidate(qc, 'plans', 'audit-log'); onClose() } })
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      <Input label="App Store product ID" value={f.appStore} onChange={(e) => setF({ ...f, appStore: e.target.value })} />
      <Input label="Google Play product ID" value={f.googlePlay} onChange={(e) => setF({ ...f, googlePlay: e.target.value })} />
      <p className="text-xs text-slate-500">Leave one empty if the plan is not sold in that store.</p>
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={save.isPending}>Save</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}

// ---- Plans tab ----
function PlansTab({ market, canChange, creating, setCreating }) {
  const qc = useQueryClient()
  const [dialog, setDialog] = useState(null) // { kind: 'change' | 'stores' | 'retire', plan }
  const { data, isLoading } = useQuery({ queryKey: ['plans', market], queryFn: () => getPlans({ market }) })
  const act = useMutation({ mutationFn: ({ id, action }) => planAction(id, action), onSuccess: () => { invalidate(qc, 'plans', 'audit-log'); setDialog(null) } })
  const rows = data ?? []
  const close = () => { setDialog(null); setCreating(false) }

  const actions = (p) => {
    const free = p.price === 0 && p.hours == null
    const items = []
    if (p.status !== 'retired') items.push({ label: 'Change price / limits', hint: 'Saves a new version. Buyers keep what they bought.', onClick: () => setDialog({ kind: 'change', plan: p }) })
    if (!free && p.status !== 'retired') items.push({ label: 'Store products', hint: 'Set the App Store and Google Play product IDs.', onClick: () => setDialog({ kind: 'stores', plan: p }) })
    if (p.status === 'draft') items.push({ label: 'Publish', hint: 'Make this draft an active plan.', onClick: () => act.mutate({ id: p.id, action: 'publish' }) })
    if (p.status === 'active' && !free) items.push({ label: p.inApp ? 'Hide in the app' : 'Show in the app', hint: p.inApp ? 'New buyers stop seeing it. Live passes keep running.' : 'New buyers can see and buy it.', onClick: () => act.mutate({ id: p.id, action: p.inApp ? 'hide' : 'show' }) })
    if (!free && p.status !== 'retired') items.push({ label: 'Retire', hint: 'Never sold again. It is not deleted.', danger: true, onClick: () => setDialog({ kind: 'retire', plan: p }) })
    return <RowMenu items={items} label={`Actions for ${p.name}`} />
  }

  const columns = [
    {
      key: 'name', label: 'Plan', sortable: true,
      render: (p) => (<div className="leading-tight"><span className="whitespace-nowrap">{p.name}</span><span className="block text-xs text-slate-400">{p.code}</span></div>),
    },
    { key: 'status', label: 'Status', sortable: true, render: (p) => <Badge status={p.status} /> },
    { key: 'inApp', label: 'In app', render: (p) => <Badge status={p.inApp ? 'shown' : 'hidden'} /> },
    { key: 'market', label: 'Market', sortable: true },
    { key: 'price', label: 'Price', sortable: true, render: price },
    { key: 'hours', label: 'Lasts', render: (p) => <span className="whitespace-nowrap">{lasts(p.hours)}</span> },
    { key: 'model', label: 'Reply model', render: (p) => <span className="whitespace-nowrap">{p.model}</span> },
    { key: 'messages', label: 'Messages', sortable: true, render: (p) => <span title={p.dailyLimit ? `${p.dailyLimit} a day at most` : 'no daily cap'}>{num(p.messages)}</span> },
    { key: 'version', label: 'Version', sortable: true },
    { key: 'sold', label: 'Sold / live', render: (p) => <span className="whitespace-nowrap">{p.sold} / {p.live}</span> },
    {
      key: 'stores', label: 'In stores',
      render: (p) => (p.stores.appStore || p.stores.googlePlay ? (
        <div className="whitespace-nowrap text-xs">
          {p.stores.appStore && <div title={p.stores.appStore}>App Store ✓</div>}
          {p.stores.googlePlay && <div title={p.stores.googlePlay}>Google Play ✓</div>}
        </div>
      ) : '—'),
    },
    ...(canChange ? [{ key: 'actions', label: 'Actions', render: actions }] : []),
  ]

  return (
    <>
      <Card>
        <Table columns={columns} rows={rows} loading={isLoading} searchable={false} pageSize={50} emptyTitle="No plans" />
        {act.isError && <p role="alert" className="mt-2 text-sm text-red-600">{act.error.message}</p>}
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{rows.length} rows · click a heading to sort · plans are never deleted; passes already sold run on</span>
          <Button variant="secondary" onClick={() => saveFile('plans.csv', toCsv(rows.map(({ benefits, stores, ...r }) => /* eslint-disable-line no-unused-vars */ ({ ...r, appStore: stores.appStore, googlePlay: stores.googlePlay }))))}>Export CSV</Button>
        </div>
      </Card>

      <Modal open={creating} onClose={close} title="New plan (a draft until published)">{creating && <PlanForm onClose={close} />}</Modal>
      <Modal open={dialog?.kind === 'change'} onClose={close} title={`New version of ${dialog?.plan.name}`}>
        {dialog?.kind === 'change' && <PlanForm plan={dialog.plan} onClose={close} />}
      </Modal>
      <Modal open={dialog?.kind === 'stores'} onClose={close} title={`Store products · ${dialog?.plan.name}`}>
        {dialog?.kind === 'stores' && <StoresForm plan={dialog.plan} onClose={close} />}
      </Modal>
      <Modal open={dialog?.kind === 'retire'} onClose={close} title={`Retire ${dialog?.plan.name}?`}
        footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button variant="danger" disabled={act.isPending} onClick={() => act.mutate({ id: dialog.plan.id, action: 'retire' })}>Retire</Button></>}>
        <p className="text-sm text-slate-600">It leaves the app and can't be sold again. It is never deleted, and passes already sold keep running.</p>
      </Modal>
    </>
  )
}

// ---- Passes tab: buyer panel ----
function Buyer({ userId, canChange, onClose }) {
  const [dialog, setDialog] = useState(null)
  const { data: u, isLoading } = useQuery({ queryKey: ['user', userId], queryFn: () => getUser(userId) })
  if (isLoading) return <Card><Loader /></Card>
  const live = u.payments.find((p) => p.pass === 'live')
  const open = (d, defaults) => setDialog({ ...d, defaults })

  const columns = [
    { key: 'when', label: 'When', render: (r) => <span className="whitespace-nowrap">{dateTime(r.when)}</span> },
    { key: 'plan', label: 'Pass' },
    { key: 'paid', label: 'Paid', render: (r) => `₹${num(r.paid)}` },
    { key: 'through', label: 'Through', render: (r) => <span className="whitespace-nowrap">{r.through}{r.test ? ' (test)' : ''}</span> },
    { key: 'pass', label: 'Status', render: (r) => <Badge status={r.pass} /> },
    ...(canChange ? [{
      key: 'refund', label: '',
      render: (r) => r.status === 'paid' && r.paid > 0 && !r.test && r.through.includes('Razorpay') && (
        <Button variant="danger" onClick={() => open({ action: 'refund', title: `Refund ₹${num(r.paid)}`, note: `The whole ₹${num(r.paid)} goes back through Razorpay, and the ${r.plan} pass ends.`, payload: { paymentId: r.id }, danger: true })}>Refund</Button>
      ),
    }] : []),
  ]
  const facts = [
    ['Live pass', live ? live.plan : 'none'], ['Ends', u.planUntil ? dateTime(u.planUntil) : '—'],
    ['Messages left', `${num(u.messagesLeft)} of ${num(u.messagesLimit)}`], ['Passes bought', u.purchases], ['Paid so far', `₹${num(u.paidTotal)}`],
  ]

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{u.email}</h3>
        <button className="text-sm text-indigo-600 underline" onClick={onClose}>Close ✕</button>
      </div>
      <div className="space-y-4">
        <dl className="space-y-1.5 rounded-lg border border-slate-200 p-3 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-4"><dt className="shrink-0 text-slate-500" style={{ width: '8rem' }}>{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        <Link to={`/users/${u.id}`} className="block text-sm text-indigo-600 underline">Open the user's page →</Link>
        <div>
          <h4 className="mb-1 text-sm font-semibold text-slate-700">Payments</h4>
          <Table columns={columns} rows={u.payments} searchable={false} emptyTitle="No payments" />
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{u.payments.length} row{u.payments.length === 1 ? '' : 's'}</span>
            <Button variant="secondary" onClick={() => saveFile(`payments-${u.id}.csv`, toCsv(u.payments))}>Export CSV</Button>
          </div>
        </div>
        {canChange && (
          <div>
            <h4 className="mb-1 text-sm font-semibold text-slate-700">Actions (reason required, logged)</h4>
            <div className="grid gap-2">
              <Button variant="secondary" disabled={!u.planUntil} onClick={() => open({ action: 'extend', title: 'Extend by … hours', note: 'The last live or queued pass ends later.' }, { hours: 24 })}>Extend by … hours</Button>
              <Button variant="secondary" onClick={() => open({ action: 'complimentary', title: 'Give a complimentary pass' })}>Give a complimentary pass</Button>
              <Button variant="danger" disabled={!live} onClick={() => open({ action: 'endPass', title: 'End the live pass', note: 'Queued passes start now. No money moves.', danger: true })}>End the live pass</Button>
            </div>
          </div>
        )}
        <p className="text-xs text-slate-500">Card or UPI details are never shown (the stores and Razorpay keep them), and neither is chat content.</p>
      </div>
      <UserActionDialog userId={u.id} market={u.market} dialog={dialog} onClose={() => setDialog(null)} />
    </Card>
  )
}

// ---- Passes tab ----
function PassesTab({ market, canChange }) {
  const [f, setF] = useState({ plan: '', status: '', kind: '' })
  const [selected, setSelected] = useState(null) // userId
  const params = { market, plan: f.plan || undefined, status: f.status || undefined, kind: f.kind || undefined }
  const { data, isLoading } = useQuery({ queryKey: ['passes', params], queryFn: () => getPasses(params), placeholderData: (p) => p })
  const rows = data ?? []
  const sel = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const nowrap = (v) => <span className="whitespace-nowrap">{v}</span>

  const columns = [
    { key: 'buyer', label: 'Buyer', sortable: true },
    { key: 'plan', label: 'Pass', sortable: true, render: (r) => nowrap(r.plan) },
    { key: 'status', label: 'Status', sortable: true, render: (r) => nowrap(<Badge status={r.status} />) },
    { key: 'starts', label: 'Starts', sortable: true, render: (r) => nowrap(short(r.starts)) },
    { key: 'ends', label: 'Ends', sortable: true, render: (r) => nowrap(short(r.ends)) },
    { key: 'paidWith', label: 'Paid with', render: (r) => nowrap(r.paidWith) },
    { key: 'paid', label: 'Paid', sortable: true, render: (r) => (r.given ? 'given' : `₹${num(r.paid)}`) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Select className="w-44" value={f.plan} onChange={sel('plan')} options={any('Any plan', PLAN_NAMES.filter((p) => p !== 'Free'))} />
        <Select className="w-44" value={f.status} onChange={sel('status')} options={any('Any status', PASS_STATUSES)} />
        <Select className="w-44" value={f.kind} onChange={sel('kind')} options={[{ value: '', label: 'Paid or given' }, { value: 'paid', label: 'Paid' }, { value: 'given', label: 'Given' }]} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <Table columns={columns} rows={rows} loading={isLoading} searchable={false} pageSize={50} onRowClick={(r) => setSelected(r.userId)} emptyTitle="No passes" />
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>{rows.length} rows · click a heading to sort · click a row for the buyer</span>
            <Button variant="secondary" onClick={() => saveFile('passes.csv', toCsv(rows.map(({ userId, ...r }) => r)) /* eslint-disable-line no-unused-vars */)}>Export CSV</Button>
          </div>
        </Card>
        {selected && <Buyer key={selected} userId={selected} canChange={canChange} onClose={() => setSelected(null)} />}
      </div>
      <p className="text-xs text-slate-500">
        Live · Queued (starts when the live pass ends) · Ended · Ended early (by an admin) · Refunded. Given = a complimentary pass from an admin.
      </p>
    </div>
  )
}

export default function PlansPasses() {
  const { user } = useAuth()
  const canChange = canChangeScreen(user, 'plans') // Plans: change (the backend must check)
  const [tab, setTab] = useState('plans')
  const [market, setMarket] = useState('all')
  const [creating, setCreating] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-start gap-3">
        <div className="chip-group">{[['plans', 'Plans'], ['passes', 'Passes']].map(([v, l]) => <Chip key={v} active={tab === v} onClick={() => setTab(v)}>{l}</Chip>)}</div>
        <div className="chip-group">{MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}</div>
        {tab === 'plans' && canChange && <Button className="ml-auto" onClick={() => setCreating(true)}>New plan</Button>}
      </div>
      {tab === 'plans'
        ? <PlansTab market={market} canChange={canChange} creating={creating} setCreating={setCreating} />
        : <PassesTab market={market} canChange={canChange} />}
    </div>
  )
}
