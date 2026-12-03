import { useState } from 'react'
import Button from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { useSetPlanStores } from '@/features/plans/hooks/usePlanMutations'

// The App Store and Google Play product IDs of a plan, with a reason. onSaved(message): the server's sentence.
export default function StoresForm({ plan, onClose, onSaved }) {
  const [f, setF] = useState({ appStore: plan.stores.appStore ?? '', googlePlay: plan.stores.googlePlay ?? '', reason: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = useSetPlanStores()
  const submit = (e) => {
    e.preventDefault()
    save.mutate({ id: plan.id, data: f }, { onSuccess: (r) => { onSaved(r.message); onClose() } })
  }
  return (
    <form className="space-y-3" onSubmit={submit}>
      <Input label="App Store product ID" pattern="[A-Za-z0-9._]{1,100}" value={f.appStore} onChange={set('appStore')} />
      <Input label="Google Play product ID" pattern="[a-z0-9][a-z0-9._]{0,99}" value={f.googlePlay} onChange={set('googlePlay')} />
      <p className="text-xs text-slate-500">Leave one empty if the plan is not sold in that store. The stores keep their own price: set it there too.</p>
      <Textarea label="Reason (5–500 characters, kept in the audit log)" required minLength={5} maxLength={500} rows={2} value={f.reason} onChange={set('reason')} />
      {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={save.isPending}>Save</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
