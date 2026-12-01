import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import { Input, Select } from '../components/ui/Input.jsx'
import { AUDIT_ACTIONS } from '../config/reports.js'
import { getAuditLog, getTeam } from '../services/endpoints.js'
import { dateTime } from '../utils/format.js'

const columns = [
  { key: 'date', label: 'When', sortable: true, render: (r) => dateTime(r.date) },
  { key: 'user', label: 'User', sortable: true },
  { key: 'action', label: 'Action', sortable: true, render: (r) => <Badge tone={r.action === 'Open conversation' ? 'yellow' : 'blue'}>{r.action}</Badge> },
  { key: 'target', label: 'Details' },
]

const noFilters = { user: '', action: '', from: '', to: '' }

export default function AuditLog() {
  const [filters, setFilters] = useState(noFilters)
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })

  const { data: team } = useQuery({ queryKey: ['team'], queryFn: getTeam })
  const { data, isLoading } = useQuery({
    queryKey: ['audit-log', filters],
    queryFn: () => getAuditLog(filters),
  })

  // Newest first
  const rows = useMemo(() => [...(data ?? [])].sort((a, b) => b.date.localeCompare(a.date)), [data])

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <Select label="User" value={filters.user} onChange={set('user')}
            options={[{ value: '', label: 'All users' }, ...(team ?? []).map((m) => m.name)]} />
          <Select label="Action" value={filters.action} onChange={set('action')}
            options={[{ value: '', label: 'All actions' }, ...AUDIT_ACTIONS]} />
          <Input label="From" type="date" value={filters.from} onChange={set('from')} />
          <Input label="To" type="date" value={filters.to} onChange={set('to')} />
          <Button variant="secondary" onClick={() => setFilters(noFilters)}>Clear filters</Button>
        </div>
      </Card>

      <Card>
        <Table columns={columns} rows={rows} loading={isLoading} emptyTitle="No activity found" />
      </Card>
    </div>
  )
}
