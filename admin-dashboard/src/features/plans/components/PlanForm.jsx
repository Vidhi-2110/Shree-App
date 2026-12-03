import { useState } from 'react'
import Button from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { useChangePlan, useCreatePlan } from '@/features/plans/hooks/usePlanMutations'
import { useModels } from '@/features/plans/hooks/usePlans'

const MARKETS = [{ value: 'india', label: 'India (rupees, GST included)' }, { value: 'overseas', label: 'Overseas (US dollars, no GST)' }]
const orNull = (v) => (v === '' ? null : Number(v))

// A new plan (a draft until published), or a new version of one (buyers keep what they bought). Both need a reason.
// onSaved(message): the server's sentence, which says when a new price must be changed in the stores too.
export default function PlanForm({ plan, onClose, onSaved }) {
  const isNew = !plan
  const create = useCreatePlan()
  const change = useChangePlan()
  const save = isNew ? create : change
  const models = useModels()
  const [f, setF] = useState(() => ({
    code: '', market: 'india', name: plan?.name ?? '', price: plan?.price ?? '', hours: plan?.hours ?? '',
    messages: plan?.messages ?? '', dailyLimit: plan?.dailyLimit ?? '', model: plan?.model ?? '',
    benefits: (plan?.benefits ?? []).join('\n'), reason: '',
  }))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const free = plan?.code === 'free'
  const currency = isNew ? (f.market === 'overseas' ? 'USD' : 'INR') : plan.currency
  // The models offered for plans. If the list didn't load, the form can only keep the plan's current model. A current
  // model that is no longer offered is replaced by the first offered one (the server refuses any other).
  const modelOptions = models.length
    ? models.map((m) => ({ value: m.ref, label: m.label }))
    : plan ? [{ value: plan.model, label: plan.model }] : []
  const model = modelOptions.some((o) => o.value === f.model) ? f.model : modelOptions[0]?.value ?? ''

  const submit = (e) => {
    e.preventDefault()
    const data = {
      name: f.name, price: Number(f.price), hours: free ? null : Number(f.hours), messages: orNull(f.messages),
      dailyLimit: orNull(f.dailyLimit), model, benefits: f.benefits.split('\n').map((b) => b.trim()).filter(Boolean), reason: f.reason,
    }
    const done = { onSuccess: (r) => { onSaved(r.message); onClose() } }
    if (isNew) create.mutate({ ...data, code: f.code, market: f.market }, done)
    else change.mutate({ id: plan.id, data }, done)
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      {!isNew && <p className="-mt-2 text-xs text-slate-500">Sold in {plan.market === 'both' ? 'both markets' : plan.market}. Buyers keep what they bought.</p>}
      {isNew && (
        <>
          <Input label="Code (lowercase letters, digits and _; it never changes)" required pattern="[a-z][a-z0-9_]{1,19}" value={f.code} onChange={set('code')} />
          <Select label="Market" value={f.market} onChange={set('market')} options={MARKETS} />
        </>
      )}
      <Input label="Name in the app" required maxLength={40} value={f.name} onChange={set('name')} />
      <Input label={currency === 'USD' ? 'Price in $ (no GST)' : 'Price in ₹ (GST included)'} type="number" min={free ? 0 : 1} step="0.01" required value={f.price} onChange={set('price')} disabled={free} />
      {!free && <Input label="Lasts (hours)" type="number" min="1" max="8784" required value={f.hours} onChange={set('hours')} />}
      <Input label="Message limit (empty = no cap)" type="number" min="1" value={f.messages} onChange={set('messages')} />
      <Input label="Daily limit (empty = no cap)" type="number" min="1" value={f.dailyLimit} onChange={set('dailyLimit')} />
      {modelOptions.length
        ? <Select label="Reply model (the models we run)" value={model} onChange={set('model')} options={modelOptions} />
        : <p className="text-sm text-red-600">The reply models couldn&apos;t be loaded. Close this and try again.</p>}
      <Textarea label="Benefits, one per line (up to 6, 60 characters each)" rows={3} value={f.benefits} onChange={set('benefits')} />
      <Textarea label="Reason (5–500 characters, kept in the audit log)" required minLength={5} maxLength={500} rows={2} value={f.reason} onChange={set('reason')} />
      {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={save.isPending || !model}>{isNew ? 'Create draft' : 'Save new version'}</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
