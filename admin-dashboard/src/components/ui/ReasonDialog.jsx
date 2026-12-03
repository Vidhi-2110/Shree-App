import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'

const MIN_REASON = 5 // the server asks for 5 to 500 characters

// One dialog for every support action on a user (refund, suspend, extend a pass, ...). A reason is always required and logged.
// It only collects the answers; the feature that opens it sends them (onSubmit) and says if that is pending or failed.
//   dialog = { action, title, payload?, danger?, note?, defaults? }   market = the user's market (india | overseas)
//   planOptions = the plans a complimentary pass can be, as [{ code, name, hours }] (only needed for the 'complimentary' action)
// A complimentary pass lasts the plan's length and starts now, or when the live pass ends: the server decides, not the form.
export default function ReasonDialog({ dialog, market, planOptions = [], pending, error, onSubmit, onClose }) {
  if (!dialog) return null
  return <Inner key={`${dialog.action}-${JSON.stringify(dialog.payload ?? {})}`} {...{ dialog, market, planOptions, pending, error, onSubmit, onClose }} />
}

function Inner({ dialog, market, planOptions, pending, error, onSubmit, onClose }) {
  const [reason, setReason] = useState('')
  const [extra, setExtra] = useState(dialog.defaults ?? {})
  const [confirmText, setConfirmText] = useState('')
  const give = dialog.action === 'complimentary'

  const planValue = extra.plan ?? planOptions[0]?.code ?? ''
  const shortReason = reason.trim().length < MIN_REASON
  const blocked = pending || shortReason || (dialog.action === 'delete' && confirmText !== 'DELETE') || (give && !planOptions.length)

  const submit = (e) => {
    e.preventDefault()
    if (blocked) return
    onSubmit({ reason: reason.trim(), ...dialog.payload, ...extra, ...(give && { plan: planValue }) })
  }

  return (
    <Modal open onClose={onClose} title={dialog.title}>
      <form className="space-y-3" onSubmit={submit}>
        {dialog.note && <p className="text-sm text-slate-600">{dialog.note}</p>}
        {dialog.action === 'market' && (
          <Select label="Market" options={[{ value: 'india', label: 'India' }, { value: 'overseas', label: 'Overseas' }]}
            value={extra.market} onChange={(e) => setExtra({ ...extra, market: e.target.value })} />
        )}
        {give && (
          <Select label={`Plan (${market} market)`} value={planValue} onChange={(e) => setExtra({ ...extra, plan: e.target.value })}
            options={planOptions.length
              ? planOptions.map((p) => ({ value: p.code, label: `${p.name} · ${p.hours} h` }))
              : [{ value: '', label: 'No plan on sale in this market' }]} />
        )}
        {dialog.action === 'extend' && (
          <Input label="Hours (1 to 720 at a time)" type="number" min="1" max="720" required value={extra.hours ?? 24} onChange={(e) => setExtra({ ...extra, hours: e.target.value })} />
        )}
        <Textarea label={`Reason (at least ${MIN_REASON} characters, logged)`} required minLength={MIN_REASON} maxLength={500} rows={3}
          value={reason} onChange={(e) => setReason(e.target.value)} />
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
