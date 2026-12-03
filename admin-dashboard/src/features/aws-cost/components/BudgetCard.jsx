import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/context/AuthContext'
import { canChange } from '@/lib/permissions'
import { useUpdateAwsBudget } from '@/features/aws-cost/hooks/useUpdateAwsBudget'
import { usd } from '@/features/aws-cost/components/awsFormat'

// The monthly budget, the alert level and the forecast. People who may change Settings can change the budget.
export default function BudgetCard({ budget, env }) {
  const { user } = useAuth()
  const canEdit = canChange(user, 'settings') // the AWS budget lives in Settings
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ monthly: '', alertPct: '', reason: '' })
  const save = useUpdateAwsBudget(env)

  return (
    <Card title="Budget">
      <dl className="grid max-w-md grid-cols-2 gap-y-1 text-sm">
        <dt className="text-slate-500">Monthly budget</dt><dd className="font-medium">{usd(budget.monthly)}</dd>
        <dt className="text-slate-500">Alert at</dt><dd className="font-medium">{budget.alertPct}% of the budget</dd>
        <dt className="text-slate-500">Forecast</dt><dd className="font-medium">{usd(budget.forecast)} · {budget.forecastPct}% of the budget</dd>
      </dl>
      <div className="relative mt-4 h-3 rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${budget.over ? 'bg-red-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(budget.forecastPct, 100)}%` }} />
        <div className="absolute -top-1 h-5 w-0.5 bg-amber-500" style={{ left: `${budget.alertPct}%` }} title={`Alert at ${budget.alertPct}%`} />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Owners will get an email when the forecast passes the alert level, once AWS is connected; until then this screen warns.
      </p>
      {canEdit && (
        <div className="mt-3">
          <Button onClick={() => { setForm({ monthly: budget.monthly, alertPct: budget.alertPct, reason: '' }); save.reset(); setOpen(true) }}>Change budget</Button>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`Change ${env} budget`}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(form, { onSuccess: () => setOpen(false) }) }}>
          <Input label="Monthly budget ($)" type="number" min="1" max="100000" step="1" required value={form.monthly}
            onChange={(e) => setForm({ ...form, monthly: e.target.value })} />
          <Input label="Alert at (% of the budget, for production and staging)" type="number" min="1" max="100" required value={form.alertPct}
            onChange={(e) => setForm({ ...form, alertPct: e.target.value })} />
          <Input label="Reason (goes in the audit log)" required minLength={5} maxLength={500} value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>Save budget</Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
