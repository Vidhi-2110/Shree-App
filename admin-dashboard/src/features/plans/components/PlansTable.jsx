import { useState } from 'react'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import RowMenu from '@/components/ui/RowMenu'
import { omit, saveFile, toCsv } from '@/lib/file'
import { num } from '@/lib/format'
import { usePlanAction } from '@/features/plans/hooks/usePlanMutations'
import PlanForm from '@/features/plans/components/PlanForm'
import StoresForm from '@/features/plans/components/StoresForm'
import { lasts, price } from '@/features/plans/components/planFormat'

// The plan catalog. People who may change Plans get an Actions menu per plan: new version, store products, publish,
// show or hide in the app, retire (a plan is never deleted; passes already sold run on).
export default function PlansTable({ rows, canChange, creating, onCloseCreate }) {
  const [dialog, setDialog] = useState(null) // { kind: 'change' | 'stores' | 'retire', plan }
  const act = usePlanAction()
  const close = () => { setDialog(null); onCloseCreate() }

  const actions = (p) => {
    const free = p.price === 0 && p.hours == null
    const run = (action) => () => act.mutate({ id: p.id, action })
    const items = []
    if (p.status !== 'retired') items.push({ label: 'Change price / limits', hint: 'Saves a new version. Buyers keep what they bought.', onClick: () => setDialog({ kind: 'change', plan: p }) })
    if (!free && p.status !== 'retired') items.push({ label: 'Store products', hint: 'Set the App Store and Google Play product IDs.', onClick: () => setDialog({ kind: 'stores', plan: p }) })
    if (p.status === 'draft') items.push({ label: 'Publish', hint: 'Make this draft an active plan.', onClick: run('publish') })
    if (p.status === 'active' && !free) items.push({ label: p.inApp ? 'Hide in the app' : 'Show in the app', hint: p.inApp ? 'New buyers stop seeing it. Live passes keep running.' : 'New buyers can see and buy it.', onClick: run(p.inApp ? 'hide' : 'show') })
    if (!free && p.status !== 'retired') items.push({ label: 'Retire', hint: 'Never sold again. It is not deleted.', danger: true, onClick: () => setDialog({ kind: 'retire', plan: p }) })
    return <RowMenu items={items} label={`Actions for ${p.name}`} />
  }

  const columns = [
    { key: 'name', label: 'Plan', sortable: true, render: (p) => (<div className="leading-tight"><span className="whitespace-nowrap">{p.name}</span><span className="block text-xs text-slate-400">{p.code}</span></div>) },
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
  const exportRows = rows.map((p) => ({ ...p, appStore: p.stores.appStore, googlePlay: p.stores.googlePlay, benefits: undefined, stores: undefined }))

  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} pageSize={50} emptyTitle="No plans" />
      {act.isError && <p role="alert" className="mt-2 text-sm text-red-600">{act.error.message}</p>}
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>{rows.length} rows · click a heading to sort · plans are never deleted; passes already sold run on</span>
        <Button variant="secondary" onClick={() => saveFile('plans.csv', toCsv(exportRows.map((r) => omit(r, ['benefits', 'stores']))))}>Export CSV</Button>
      </div>

      <Modal open={creating} onClose={close} title="New plan (a draft until published)">{creating && <PlanForm onClose={close} />}</Modal>
      <Modal open={dialog?.kind === 'change'} onClose={close} title={`New version of ${dialog?.plan.name}`}>
        {dialog?.kind === 'change' && <PlanForm plan={dialog.plan} onClose={close} />}
      </Modal>
      <Modal open={dialog?.kind === 'stores'} onClose={close} title={`Store products · ${dialog?.plan.name}`}>
        {dialog?.kind === 'stores' && <StoresForm plan={dialog.plan} onClose={close} />}
      </Modal>
      <Modal open={dialog?.kind === 'retire'} onClose={close} title={`Retire ${dialog?.plan.name}?`}
        footer={(
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button variant="danger" disabled={act.isPending} onClick={() => act.mutate({ id: dialog.plan.id, action: 'retire' }, { onSuccess: close })}>Retire</Button>
          </>
        )}>
        <p className="text-sm text-slate-600">It leaves the app and can&apos;t be sold again. It is never deleted, and passes already sold keep running.</p>
      </Modal>
    </Card>
  )
}
