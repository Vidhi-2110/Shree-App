import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import RowMenu from '@/components/ui/RowMenu'
import TableFooter from '@/components/ui/TableFooter'
import { dateTime } from '@/lib/format'
import { SCREENS } from '@/config/permissions'
import ScreenChip, { Chip, RoleChip } from '@/features/team/components/ScreenChip'
import { roleColor } from '@/config/permissions'

// What they may use: a pill per screen (✎ = may change). Owners may use everything.
function MayUse({ m }) {
  if (m.role === 'owner') return <Chip color={roleColor('owner')}>Everything ✎</Chip>
  const screens = SCREENS.filter((s) => m.permissions[s.key] && m.permissions[s.key] !== 'none')
  if (!screens.length) return <span className="text-xs">nothing</span>
  return (
    <span className="flex flex-wrap gap-1.5">
      {screens.map((s) => <ScreenChip key={s.key} screen={s} change={m.permissions[s.key] === 'change'} />)}
    </span>
  )
}

// The people: name, email, role, what they may use, status, last sign-in, and a menu of actions (not on your own row).
export default function TeamTable({ rows, me, error, onEdit, onAction }) {
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'role', label: 'Role', sortable: true, render: (m) => <RoleChip role={m.role} /> },
    { key: 'may', label: 'May use', render: (m) => <MayUse m={m} /> },
    {
      key: 'status', label: 'Status', sortable: true,
      render: (m) => (
        <span className="whitespace-nowrap">
          <Badge status={m.status} />
          {m.inviteExpires && <span className="block text-xs text-slate-400">password until {dateTime(m.inviteExpires)}</span>}
        </span>
      ),
    },
    { key: 'lastSignIn', label: 'Last sign-in', sortable: true, render: (m) => <span className="whitespace-nowrap">{m.lastSignIn ? dateTime(m.lastSignIn) : 'not yet'}</span> },
    {
      key: 'actions', label: 'Actions',
      render: (m) => (m.email.toLowerCase() === me?.toLowerCase() ? <span className="text-sm text-slate-400">you</span> : (
        <RowMenu label={`Actions for ${m.name}`} items={[
          { label: 'Permissions…', hint: 'Change their role and what they may see or change.', onClick: () => onEdit(m) },
          m.status === 'disabled'
            ? { label: 'Turn on', hint: 'They can sign in again.', onClick: () => onAction('on', m) }
            : { label: 'Turn off', hint: 'Removes their access: they are signed out and cannot sign in.', danger: true, onClick: () => onAction('off', m) },
          { label: 'Reset', hint: 'Their password stops working and a new temporary one is emailed.', onClick: () => onAction('reset', m) },
        ]} />
      )),
    },
  ]

  return (
    <Card>
      <Table columns={columns} rows={rows} searchable={false} pageSize={50} emptyTitle="No team members" />
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error.message}</p>}
      <TableFooter rows={rows} />
    </Card>
  )
}
