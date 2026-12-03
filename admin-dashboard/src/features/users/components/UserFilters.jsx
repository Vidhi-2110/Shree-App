import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { Chip } from '@/components/ui/FilterBar'
import { Input, Select } from '@/components/ui/Input'
import { GROUPS } from '@/features/users/hooks/useUserFilters'
import { usePlanChoices } from '@/features/users/hooks/usePlanChoices'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const STATUSES = [{ value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }]
const SORTS = [
  { value: 'last_active_at', label: 'Last active' }, { value: 'signed_up_at', label: 'Signed up' },
  { value: 'messages', label: 'Messages' }, { value: 'cost_30d', label: 'Cost 30 days' }, { value: 'cost_all_time', label: 'Cost all time' },
]
const ORDERS = [{ value: 'desc', label: 'Newest / highest first' }, { value: 'asc', label: 'Oldest / lowest first' }]
const any = (label, list) => [{ value: '', label }, ...list]

// The market tabs, and the search form: exact user ID or email, activity group, status, gender, plan, sign-up dates and sort.
export default function UserFilters({ filters }) {
  const { market, setMarket, draft, setDraft, apply, clear } = filters
  const set = (k) => (e) => setDraft({ ...draft, [k]: e.target.value })
  const plans = usePlanChoices().filter((p) => p.code !== 'free').map((p) => ({ value: p.code, label: `${p.name} (${p.market})` }))

  return (
    <>
      <div className="chip-group">
        {MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}
      </div>

      <Card>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => { e.preventDefault(); apply() }}>
          <Input className="lg:col-span-2" label="Search" placeholder="Exact user ID or email" value={draft.q} onChange={set('q')} />
          <Select label="Activity group" value={draft.group} onChange={set('group')} options={any('Any group', GROUPS)} />
          <Select label="Status" value={draft.status} onChange={set('status')} options={any('Any status', STATUSES)} />
          <Select label="Gender" value={draft.gender} onChange={set('gender')} options={any('Any gender', ['male', 'female'])} />
          <Select label="Plan" value={draft.plan} onChange={set('plan')} options={any('Any plan', [{ value: 'free', label: 'Free' }, ...plans])} />
          <Input label="Signed up from" type="date" value={draft.from} onChange={set('from')} />
          <Input label="Signed up to" type="date" value={draft.to} onChange={set('to')} />
          <Select label="Sort by" value={draft.sort} onChange={set('sort')} options={SORTS} />
          <Select label="Order" value={draft.order} onChange={set('order')} options={ORDERS} />
          <div className="flex items-end gap-2 lg:col-span-2">
            <Button type="submit">Search</Button>
            <Button type="button" variant="secondary" onClick={clear}>Clear</Button>
          </div>
        </form>
        <p className="mt-3 text-xs text-slate-500">
          Activity by last message: Active ≤ 7 days · Cooling 8–30 · Inactive 31–90 · Dormant 90+ · Never started (under 3 messages).
          Tokens and cost include chat and memory work. No chat content anywhere in the admin.
        </p>
      </Card>
    </>
  )
}
