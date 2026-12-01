import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import { Input, Select } from '../components/ui/Input.jsx'
import { ROLES } from '../config/reports.js'
import { getTeam, inviteMember, updateMemberRole, removeMember } from '../services/endpoints.js'

export default function Team() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['team'] })
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invite, setInvite] = useState({ email: '', role: 'Support' })
  const [toRemove, setToRemove] = useState(null)

  const { data, isLoading } = useQuery({ queryKey: ['team'], queryFn: getTeam })

  const inviteMut = useMutation({
    mutationFn: inviteMember,
    onSuccess: () => { refresh(); setInviteOpen(false); setInvite({ email: '', role: 'Support' }) },
  })
  const roleMut = useMutation({ mutationFn: ({ id, role }) => updateMemberRole(id, role), onSuccess: refresh })
  const removeMut = useMutation({
    mutationFn: removeMember,
    onSuccess: () => { refresh(); setToRemove(null) },
  })

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'role', label: 'Role', sortable: true,
      render: (r) => (
        <select
          value={r.role}
          onChange={(e) => roleMut.mutate({ id: r.id, role: e.target.value })}
          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
          aria-label={`Role for ${r.name}`}
        >
          {ROLES.map((role) => <option key={role}>{role}</option>)}
        </select>
      ),
    },
    { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
    { key: 'remove', label: '', render: (r) => <Button variant="secondary" onClick={() => setToRemove(r)}>Remove</Button> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setInviteOpen(true)}>Invite member</Button>
      </div>
      <Card><Table columns={columns} rows={data} loading={isLoading} emptyTitle="No team members" /></Card>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite member">
        <form
          className="space-y-3"
          onSubmit={(e) => { e.preventDefault(); inviteMut.mutate(invite) }}
        >
          <Input label="Email" type="email" required value={invite.email}
            onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
          <Select label="Role" options={ROLES} value={invite.role}
            onChange={(e) => setInvite({ ...invite, role: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={inviteMut.isPending}>Send invite</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        onConfirm={() => removeMut.mutate(toRemove.id)}
        loading={removeMut.isPending}
        danger
        title="Remove member"
        message={`Remove ${toRemove?.name} (${toRemove?.email}) from the team?`}
        confirmLabel="Remove"
      />
    </div>
  )
}
