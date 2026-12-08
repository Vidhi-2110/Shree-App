import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { TEAM_ROLES, presetFor } from '@/config/permissions'
import { useSaveMember } from '@/features/team/hooks/useTeamMutations'
import PermissionGrid from '@/features/team/components/PermissionGrid'

// Invite someone (member = null) or change someone's role and permissions. onSaved(result): an invite's answer.
export default function MemberDialog({ member, onClose, onSaved }) {
  const isNew = !member
  const [f, setF] = useState({ email: '', name: '', role: member?.role ?? 'viewer', permissions: member?.permissions ?? presetFor('viewer') })
  const save = useSaveMember(member, { onSuccess: (res) => { if (isNew) onSaved(res); onClose() } })
  const owner = f.role === 'owner'
  const pickRole = (role) => setF({ ...f, role, permissions: presetFor(role) }) // a role is the starting point; adjust below

  return (
    <Modal open onClose={onClose} title={isNew ? 'Invite someone' : `Permissions · ${member.name}`}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(f) }}>
        {isNew && (
          <>
            <Input label="Email" type="email" required maxLength={254} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            <Input label="Name" required maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </>
        )}
        <Select label="Role (a starting point; adjust below)" value={f.role} onChange={(e) => pickRole(e.target.value)} options={TEAM_ROLES} />
        <div>
          <p className="mb-1 text-sm font-medium text-slate-700">What they may do:</p>
          <div className="rounded-lg border border-slate-200 px-3 py-1">
            <PermissionGrid value={owner ? presetFor('owner') : f.permissions} disabled={owner} owner={owner} onChange={(permissions) => setF({ ...f, permissions })} />
          </div>
          {owner && <p className="mt-1 text-xs text-slate-500">Owners may use everything, and they manage the team.</p>}
        </div>
        {isNew && (
          <p className="text-xs text-slate-500">
            We email them their sign-in email and a temporary password (48 hours). They choose their own password at the first
            sign-in, and each sign-in we email them a code.
          </p>
        )}
        {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
        <div className="flex gap-2 pt-1">
          <Button type="submit" disabled={save.isPending}>{isNew ? 'Send invitation' : 'Save'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  )
}
