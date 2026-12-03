import { useState } from 'react'
import Button from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { REPLY_MODELS } from '@/config/constants'
import { useChangePlan, useCreatePlan } from '@/features/plans/hooks/usePlanMutations'

// A new plan (a draft until published), or a new version of one (a reason is required; buyers keep what they bought).
export default function PlanForm({ plan, onClose }) {
  const isNew = !plan
  const create = useCreatePlan()
  const change = useChangePlan()
  const save = isNew ? create : change
  const [f, setF] = useState(() => ({
    name: plan?.name ?? '', market: plan?.market ?? 'India', price: plan?.price ?? '', hours: plan?.hours ?? '',
    messages: plan?.messages ?? '', dailyLimit: plan?.dailyLimit ?? '', model: plan?.model ?? REPLY_MODELS[0],
    benefits: (plan?.benefits ?? []).join('\n'), reason: '',
  }))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const free = plan?.price === 0 && plan?.hours == null

  const submit = (e) => {
    e.preventDefault()
    const data = {
      name: f.name.trim(), price: Number(f.price), hours: free ? null : Number(f.hours), messages: Number(f.messages),
      dailyLimit: f.dailyLimit === '' ? null : Number(f.dailyLimit), model: f.model,
      benefits: f.benefits.split('\n').map((b) => b.trim()).filter(Boolean),
    }
    if (isNew) create.mutate({ ...data, market: f.market }, { onSuccess: onClose })
    else change.mutate({ id: plan.id, data: { ...data, reason: f.reason } }, { onSuccess: onClose })
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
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
