import { useState } from 'react'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import RowMenu from '@/components/ui/RowMenu'
import { Textarea } from '@/components/ui/Input'
import { words } from '@/lib/adapt'
import { num } from '@/lib/format'
import { usePlanAction } from '@/features/plans/hooks/usePlanMutations'
import { useModels } from '@/features/plans/hooks/usePlans'
import PlanForm from '@/features/plans/components/PlanForm'
import StoresForm from '@/features/plans/components/StoresForm'
import { lasts, price } from '@/features/plans/components/planFormat'

// What each simple action asks before it runs (a reason is always required and logged).
const CONFIRM = {
  publish: { title: 'Publish', text: 'It becomes an active plan.' },
  show: { title: 'Show in the app', text: 'New buyers can see and buy it.' },
  hide: { title: 'Hide in the app', text: 'New buyers stop seeing it. Live passes keep running.' },
  retire: { title: 'Retire', text: "It leaves the app and can't be sold again. It is never deleted, and passes already sold keep running.", danger: true },
}

// The plan catalog. People who may change Plans get an Actions menu per plan: new version, store products, publish,
// show or hide in the app, retire (a plan is never deleted; passes already sold run on). The server's answer to the last
// change shows above the table (for a new price it says to change the stores too).
export default function PlansTable({ rows, canChange, creating, onCloseCreate }) {
  const [dialog, setDialog] = useState(null) // { kind: 'change' | 'stores' | publish | show | hide | retire, plan }
  const [notice, setNotice] = useState('')
  const models = useModels()
  const close = () => { setDialog(null); onCloseCreate() }

  const actions = (p) => {
    const free = p.code === 'free'
    const ask = (kind) => () => setDialog({ kind, plan: p })
    const items = []
    if (p.status !== 'retired') items.push({ label: 'Change price / limits', hint: 'Saves a new version. Buyers keep what they bought.', onClick: ask('change') })
    if (!free && p.status !== 'retired') items.push({ label: 'Store products', hint: 'Set the App Store and Google Play product IDs.', onClick: ask('stores') })
    if (p.status === 'draft' && !free) items.push({ label: 'Publish', hint: CONFIRM.publish.text, onClick: ask('publish') })
    if (p.status !== 'retired' && !free) items.push({ label: p.inApp ? 'Hide in the app' : 'Show in the app', hint: CONFIRM[p.inApp ? 'hide' : 'show'].text, onClick: ask(p.inApp ? 'hide' : 'show') })
    if (!free && p.status !== 'retired') items.push({ label: 'Retire', hint: 'Never sold again. It is not deleted.', danger: true, onClick: ask('retire') })
    return <RowMenu items={items} label={`Actions for ${p.name}`} />
  }

  const columns = [
    { key: 'name', label: 'Plan', sortable: true, render: (p) => (<div className="leading-tight"><span className="whitespace-nowrap">{p.name}</span><span className="block text-xs text-slate-400">{p.code}</span></div>) },
    { key: 'status', label: 'Status', sortable: true, render: (p) => <Badge status={p.status} /> },
    { key: 'inApp', label: 'In app', render: (p) => <Badge status={p.inApp ? 'shown' : 'hidden'} /> },
    { key: 'market', label: 'Market', sortable: true, render: (p) => words(p.market) },
    { key: 'price', label: 'Price', sortable: true, render: price },
    { key: 'hours', label: 'Lasts', render: (p) => <span className="whitespace-nowrap">{lasts(p.hours)}</span> },
    { key: 'model', label: 'Reply model', render: (p) => <span className="whitespace-nowrap">{models.find((m) => m.ref === p.model)?.label ?? p.model}</span> },
    { key: 'messages', label: 'Messages', sortable: true, render: (p) => <span title={p.dailyLimit ? `${p.dailyLimit} a day at most` : 'no daily cap'}>{p.messages == null ? 'no cap' : num(p.messages)}</span> },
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
    <Card>
      {notice && (
        <p role="status" className="mb-3 flex items-start justify-between gap-3 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">
          <span>{notice}</span><button className="text-indigo-600 underline" onClick={() => setNotice('')}>Dismiss</button>
        </p>
      )}
      <Table columns={columns} rows={rows} searchable={false} pageSize={50} emptyTitle="No plans" />
      <p className="mt-3 text-xs text-slate-500">
        {rows.length} rows · click a heading to sort · plans are never deleted; passes already sold run on
      </p>

      <Modal open={creating} onClose={close} title="New plan (a draft until published)">{creating && <PlanForm onClose={close} onSaved={setNotice} />}</Modal>
      <Modal open={dialog?.kind === 'change'} onClose={close} title={`New version of ${dialog?.plan.name}`}>
        {dialog?.kind === 'change' && <PlanForm plan={dialog.plan} onClose={close} onSaved={setNotice} />}
      </Modal>
      <Modal open={dialog?.kind === 'stores'} onClose={close} title={`Store products · ${dialog?.plan.name}`}>
        {dialog?.kind === 'stores' && <StoresForm plan={dialog.plan} onClose={close} onSaved={setNotice} />}
      </Modal>
      {CONFIRM[dialog?.kind] && <ConfirmAction key={`${dialog.kind}-${dialog.plan.id}`} dialog={dialog} onClose={close} onSaved={setNotice} />}
    </Card>
  )
}

// Publish, show, hide or retire one plan, with a reason.
function ConfirmAction({ dialog, onClose, onSaved }) {
  const [reason, setReason] = useState('')
  const act = usePlanAction()
  const c = CONFIRM[dialog.kind]
  const submit = (e) => {
    e.preventDefault()
    act.mutate({ id: dialog.plan.id, action: dialog.kind, reason }, { onSuccess: (r) => { onSaved(r.message); onClose() } })
  }
  return (
    <Modal open onClose={onClose} title={`${c.title} · ${dialog.plan.name}`}>
      <form className="space-y-3" onSubmit={submit}>
        <p className="text-sm text-slate-600">{c.text}</p>
        <Textarea label="Reason (5–500 characters, kept in the audit log)" required minLength={5} maxLength={500} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        {act.isError && <p role="alert" className="text-sm text-red-600">{act.error.message}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={c.danger ? 'danger' : 'primary'} disabled={act.isPending || reason.trim().length < 5}>{c.title}</Button>
        </div>
      </form>
    </Modal>
  )
}
