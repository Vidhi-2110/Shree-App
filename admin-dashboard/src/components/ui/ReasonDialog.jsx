import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'

// One dialog for every support action on a user (refund, suspend, extend a pass, ...). A reason is always required and logged.
// It only collects the answers; the feature that opens it sends them (onSubmit) and says if that is pending or failed.
//   dialog = { action, title, payload?, danger?, note?, defaults? }   market = the user's market
//   planOptions = the plans a complimentary pass can be, as [{ name, hours }] (only needed for the 'complimentary' action)
export default function ReasonDialog({ dialog, market, planOptions = [], pending, error, onSubmit, onClose }) {
  if (!dialog) return null
  return <Inner key={`${dialog.action}-${JSON.stringify(dialog.payload ?? {})}`} {...{ dialog, market, planOptions, pending, error, onSubmit, onClose }} />
}

function Inner({ dialog, market, planOptions, pending, error, onSubmit, onClose }) {
  const [reason, setReason] = useState('')
  const [extra, setExtra] = useState(dialog.defaults ?? {})
  const [confirmText, setConfirmText] = useState('')
  const give = dialog.action === 'complimentary'

  const pickPlan = (name) => setExtra({ ...extra, plan: name, hours: planOptions.find((p) => p.name === name)?.hours ?? extra.hours })
  const planValue = extra.plan ?? planOptions[0]?.name ?? ''
  const hoursValue = extra.hours ?? planOptions.find((p) => p.name === planValue)?.hours ?? ''
  const blocked = pending || !reason.trim() || (dialog.action === 'delete' && confirmText !== 'DELETE') || (give && !planOptions.length)

  const submit = (e) => {
    e.preventDefault()
    if (blocked) return
    onSubmit({ reason, ...dialog.payload, ...extra, ...(give && { plan: planValue, hours: hoursValue, start: extra.start ?? 'now' }) })
  }

  return (
    <Modal open onClose={onClose} title={dialog.title}>
      <form className="space-y-3" onSubmit={submit}>
        {dialog.note && <p className="text-sm text-slate-600">{dialog.note}</p>}
        {dialog.action === 'market' && (
          <Select label="Market" options={['India', 'Overseas']} value={extra.market} onChange={(e) => setExtra({ ...extra, market: e.target.value })} />
        )}
        {give && (
          <>
            <Select label={`Plan (${market} market)`} value={planValue} onChange={(e) => pickPlan(e.target.value)}
              options={planOptions.length ? planOptions.map((p) => p.name) : ['No active plan for this market']} />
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
        {error && <p role="alert" className="text-sm text-red-600">{error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={dialog.danger ? 'danger' : 'primary'} disabled={blocked}>Confirm</Button>
        </div>
      </form>
    </Modal>
  )
}
