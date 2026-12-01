import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import Loader from '../components/ui/Loader.jsx'
import { Input, Select } from '../components/ui/Input.jsx'
import { getPlans, createPlan, updatePlan } from '../services/endpoints.js'
import { inr, num } from '../utils/format.js'

const emptyPlan = { name: '', price: 0, messagesPerDay: 30, status: 'Active', features: [] }

function PlanForm({ plan, onClose, onSave, saving }) {
  const [form, setForm] = useState({ ...plan, features: plan.features.join(', ') })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    onSave({
      ...form,
      price: Number(form.price),
      messagesPerDay: Number(form.messagesPerDay),
      features: form.features.split(',').map((f) => f.trim()).filter(Boolean),
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Input label="Name" required value={form.name} onChange={set('name')} />
      <Input label="Price per month (₹)" type="number" min="0" required value={form.price} onChange={set('price')} />
      <Input label="Messages per day" type="number" min="1" required value={form.messagesPerDay} onChange={set('messagesPerDay')} />
      <Input label="Features (comma separated)" value={form.features} onChange={set('features')} />
      <Select label="Status" options={['Active', 'Inactive']} value={form.status} onChange={set('status')} />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={saving}>Save</Button>
      </div>
    </form>
  )
}

export default function PlansPricing() {
  const qc = useQueryClient()
  const [editing, setEditing] = useState(null) // plan object, or emptyPlan for a new one
  const { data, isLoading } = useQuery({ queryKey: ['plans'], queryFn: getPlans })

  const save = useMutation({
    mutationFn: (plan) => (plan.id ? updatePlan(plan.id, plan) : createPlan(plan)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['plans'] })
      qc.invalidateQueries({ queryKey: ['audit-log'] })
      setEditing(null)
    },
  })

  if (isLoading) return <Loader />

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setEditing(emptyPlan)}>New plan</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map((p) => (
          <Card key={p.id}>
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <Badge status={p.status} />
            </div>
            <p className="mt-2 text-2xl font-semibold">{p.price ? `${inr(p.price)}/mo` : 'Free'}</p>
            <p className="text-sm text-slate-500">{num(p.messagesPerDay)} messages per day</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {p.features.map((f) => <li key={f}>{f}</li>)}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-sm text-slate-500">{num(p.subscribers)} subscribers</span>
              <Button variant="secondary" onClick={() => setEditing(p)}>Edit</Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit plan' : 'New plan'}>
        {editing && (
          <PlanForm
            key={editing.id ?? 'new'}
            plan={editing}
            saving={save.isPending}
            onClose={() => setEditing(null)}
            onSave={(plan) => save.mutate(plan)}
          />
        )}
      </Modal>
    </div>
  )
}
