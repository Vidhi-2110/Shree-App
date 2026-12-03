import { useState } from 'react'
import Button from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useSetPlanStores } from '@/features/plans/hooks/usePlanMutations'

// The App Store and Google Play product IDs of a plan.
export default function StoresForm({ plan, onClose }) {
  const [f, setF] = useState({ appStore: plan.stores.appStore ?? '', googlePlay: plan.stores.googlePlay ?? '' })
  const save = useSetPlanStores()
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ id: plan.id, data: f }, { onSuccess: onClose }) }}>
      <Input label="App Store product ID" value={f.appStore} onChange={(e) => setF({ ...f, appStore: e.target.value })} />
      <Input label="Google Play product ID" value={f.googlePlay} onChange={(e) => setF({ ...f, googlePlay: e.target.value })} />
      <p className="text-xs text-slate-500">Leave one empty if the plan is not sold in that store.</p>
      {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={save.isPending}>Save</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
