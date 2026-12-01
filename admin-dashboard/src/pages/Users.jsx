import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import { Select } from '../components/ui/Input.jsx'
import { USER_STATUSES, PLAN_NAMES } from '../config/reports.js'
import { getUsers, updateUserStatus } from '../services/endpoints.js'
import { dateOnly, dateTime, num } from '../utils/format.js'

export default function Users() {
  const qc = useQueryClient()
  const [filters, setFilters] = useState({ status: '', plan: '' })
  const [target, setTarget] = useState(null) // { user, status } waiting for confirmation

  const { data, isLoading } = useQuery({ queryKey: ['users', filters], queryFn: () => getUsers(filters) })

  const change = useMutation({
    mutationFn: ({ user, status }) => updateUserStatus(user.id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['audit-log'] })
      setTarget(null)
    },
  })

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'plan', label: 'Plan', sortable: true, render: (r) => <Badge tone="blue">{r.plan}</Badge> },
    { key: 'signedUp', label: 'Signed up', sortable: true, render: (r) => dateOnly(r.signedUp) },
    { key: 'lastActive', label: 'Last active', sortable: true, render: (r) => dateTime(r.lastActive) },
    { key: 'messages', label: 'Messages', sortable: true, render: (r) => num(r.messages) },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge status={r.status} /> },
    {
      key: 'action', label: '',
      render: (r) => r.status === 'Deleted' ? null : r.status === 'Suspended'
        ? <Button variant="secondary" onClick={() => setTarget({ user: r, status: 'Active' })}>Reactivate</Button>
        : <Button variant="secondary" onClick={() => setTarget({ user: r, status: 'Suspended' })}>Suspend</Button>,
    },
  ]

  const suspending = target?.status === 'Suspended'

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid max-w-md gap-3 sm:grid-cols-2">
          <Select label="Status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            options={[{ value: '', label: 'All statuses' }, ...USER_STATUSES]} />
          <Select label="Plan" value={filters.plan} onChange={(e) => setFilters({ ...filters, plan: e.target.value })}
            options={[{ value: '', label: 'All plans' }, ...PLAN_NAMES]} />
        </div>
      </Card>

      <Card><Table columns={columns} rows={data} loading={isLoading} emptyTitle="No users found" /></Card>

      <ConfirmModal
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={() => change.mutate(target)}
        loading={change.isPending}
        danger={suspending}
        title={suspending ? 'Suspend user' : 'Reactivate user'}
        confirmLabel={suspending ? 'Suspend' : 'Reactivate'}
        message={suspending
          ? `${target?.user.email} will be signed out and unable to use Shree until reactivated.`
          : `${target?.user.email} will be able to use Shree again.`}
      />
    </div>
  )
}
