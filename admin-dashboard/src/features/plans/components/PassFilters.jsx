import { Select } from '@/components/ui/Input'
import { PLAN_NAMES } from '@/config/constants'

const PASS_STATUSES = ['live', 'queued', 'ended', 'ended early', 'refunded']
const any = (label, list) => [{ value: '', label }, ...list]

// Filters: plan, status, paid or given.
export default function PassFilters({ filters, onChange }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.value })
  return (
    <div className="flex flex-wrap gap-3">
      <Select className="w-44" value={filters.plan} onChange={set('plan')} options={any('Any plan', PLAN_NAMES.filter((p) => p !== 'Free'))} />
      <Select className="w-44" value={filters.status} onChange={set('status')} options={any('Any status', PASS_STATUSES)} />
      <Select className="w-44" value={filters.kind} onChange={set('kind')} options={[{ value: '', label: 'Paid or given' }, { value: 'paid', label: 'Paid' }, { value: 'given', label: 'Given' }]} />
    </div>
  )
}
