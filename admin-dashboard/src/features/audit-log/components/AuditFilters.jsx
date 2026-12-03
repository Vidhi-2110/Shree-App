import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { AUDIT_ACTIONS } from '@/config/audit'

// Who, what, and which dates.
export default function AuditFilters({ filters, people, onChange, onClear }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.value })
  return (
    <Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <Select label="Who" value={filters.who} onChange={set('who')} options={[{ value: '', label: 'Everyone' }, ...people]} />
        <Select label="Action" value={filters.action} onChange={set('action')} options={[{ value: '', label: 'All actions' }, ...AUDIT_ACTIONS]} />
        <Input label="From" type="date" value={filters.from} onChange={set('from')} />
        <Input label="To" type="date" value={filters.to} onChange={set('to')} />
        <Button variant="secondary" onClick={onClear}>Clear filters</Button>
      </div>
    </Card>
  )
}
