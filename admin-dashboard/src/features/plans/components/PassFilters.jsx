import { Select } from '@/components/ui/Input'

const STATES = [
  { value: 'live', label: 'Live' }, { value: 'queued', label: 'Queued' }, { value: 'ended', label: 'Ended' },
  { value: 'ended_early', label: 'Ended early' }, { value: 'refunded', label: 'Refunded' },
]
const any = (label, list) => [{ value: '', label }, ...list]

// Filters: plan, state, bought or given. plans = the plan catalog (screen shape).
export default function PassFilters({ filters, onChange, plans }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.value })
  const sold = plans.filter((p) => p.code !== 'free').map((p) => ({ value: p.code, label: `${p.name} (${p.market})` }))
  return (
    <div className="flex flex-wrap gap-3">
      <Select className="w-44" value={filters.plan} onChange={set('plan')} options={any('Any plan', sold)} />
      <Select className="w-44" value={filters.state} onChange={set('state')} options={any('Any state', STATES)} />
      <Select className="w-44" value={filters.source} onChange={set('source')} options={[{ value: '', label: 'Bought or given' }, { value: 'purchase', label: 'Bought' }, { value: 'complimentary', label: 'Given' }]} />
    </div>
  )
}
