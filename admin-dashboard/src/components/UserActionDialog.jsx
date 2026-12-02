import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Modal from './ui/Modal.jsx'
import Button from './ui/Button.jsx'
import { Input, Select, Textarea } from './ui/Input.jsx'
import { getPlans, userAction } from '../services/endpoints.js'

// One dialog for every support action on a user (refund, suspend, extend a pass, ...). A reason is always required and logged.
// dialog = { action, title, payload?, danger?, note?, defaults? } or null. market = the user's market.
export default function UserActionDialog({ userId, market, dialog, onClose }) {
  if (!dialog) return null
  return <Inner key={`${dialog.action}-${JSON.stringify(dialog.payload ?? {})}`} {...{ userId, market, dialog, onClose }} />
}

function Inner({ userId, market, dialog, onClose }) {
  const qc = useQueryClient()
  const [reason, setReason] = useState('')
  const [extra, setExtra] = useState(dialog.defaults ?? {})
  const [confirmText, setConfirmText] = useState('')
  const give = dialog.action === 'complimentary'

  const { data: plans = [] } = useQuery({ queryKey: ['plans', 'all'], queryFn: () => getPlans(), enabled: give })
  const options = plans.filter((p) => p.status === 'active' && p.price > 0 && (p.market === 'both' || p.market === market))

  const pickPlan = (name) => setExtra({ ...extra, plan: name, hours: options.find((p) => p.name === name)?.hours ?? extra.hours })
  const planValue = extra.plan ?? options[0]?.name ?? ''
  const hoursValue = extra.hours ?? options.find((p) => p.name === planValue)?.hours ?? ''
  const run = useMutation({
    mutationFn: () => userAction(userId, dialog.action, { reason, ...dialog.payload, ...extra, ...(give && { plan: planValue, hours: hoursValue, start: extra.start ?? 'now' }) }),
    onSuccess: () => {
      for (const k of ['user', 'users', 'passes', 'plans', 'audit-log']) qc.invalidateQueries({ queryKey: [k] })
      onClose()
    },
  })

  const blocked = run.isPending || !reason.trim() || (dialog.action === 'delete' && confirmText !== 'DELETE') || (give && !options.length)

  return (
    <Modal open onClose={onClose} title={dialog.title}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!blocked) run.mutate() }}>
        {dialog.note && <p className="text-sm text-slate-600">{dialog.note}</p>}
        {dialog.action === 'market' && (
          <Select label="Market" options={['India', 'Overseas']} value={extra.market} onChange={(e) => setExtra({ ...extra, market: e.target.value })} />
        )}
        {give && (
          <>
            <Select label={`Plan (${market} market)`} value={planValue} onChange={(e) => pickPlan(e.target.value)}
              options={options.length ? options.map((p) => p.name) : ['No active plan for this market']} />
            <Input label="Hours" type="number" min="1" required value={hoursValue} onChange={(e) => setExtra({ ...extra, plan: planValue, hours: e.target.value })} />
            <Select label="Starts" value={extra.start ?? 'now'} onChange={(e) => setExtra({ ...extra, plan: planValue, hours: hoursValue, start: e.target.value })}
              options={[{ value: 'now', label: 'Now' }, { value: 'after', label: 'After the live pass ends' }]} />
          </>
        )}
        {dialog.action === 'extend' && (
          <Input label="Hours (1 to 720 at a time)" type="number" min="1" max="720" required value={extra.hours ?? 24} onChange={(e) => setExtra({ ...extra, hours: e.target.value })} />
        )}
        <Textarea label="Reason (required, logged)" required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        {dialog.action === 'delete' && (
          <Input label="Type DELETE to confirm" required value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
        )}
        {run.isError && <p role="alert" className="text-sm text-red-600">{run.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={dialog.danger ? 'danger' : 'primary'} disabled={blocked}>Confirm</Button>
        </div>
      </form>
    </Modal>
  )
}
