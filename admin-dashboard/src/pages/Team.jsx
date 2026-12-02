import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import RowMenu from '../components/ui/RowMenu.jsx'
import { Input, Select } from '../components/ui/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { SCREENS, TEAM_ROLES, presetFor } from '../config/permissions.js'
import { getTeam, inviteMember, resetMember, setMemberOn, updateMember } from '../services/endpoints.js'
import { dateTime } from '../utils/format.js'
import { saveFile, toCsv } from '../utils/file.js'

// "dashboard, ai usage, reports ✎" (✎ = may change). Owners may use everything.
function mayUse(m) {
  if (m.role === 'owner') return 'everything'
  const parts = SCREENS.filter((s) => m.permissions[s.key] !== 'none')
    .map((s) => `${s.label.toLowerCase()}${m.permissions[s.key] === 'change' ? ' ✎' : ''}`)
  return parts.length ? parts.join(', ') : 'nothing'
}

// The grid of screens × none / view / change. Screens that cannot be changed have no change option.
function PermGrid({ value, onChange, disabled }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs uppercase text-slate-500">
          <th className="py-1 font-medium">Screen</th><th className="py-1 font-medium">None</th>
          <th className="py-1 font-medium">View</th><th className="py-1 font-medium">Change</th>
        </tr>
      </thead>
      <tbody>
        {SCREENS.map((s) => (
          <tr key={s.key} className="border-t border-slate-100">
            <td className="py-1.5">{s.label}</td>
            {['none', 'view', 'change'].map((lvl) => (
              <td key={lvl} className="py-1.5">
                {lvl === 'change' && !s.change ? <span className="text-slate-300">—</span> : (
                  <label className="flex items-center gap-1.5">
                    <input type="radio" name={`perm-${s.key}`} disabled={disabled} checked={value[s.key] === lvl}
                      onChange={() => onChange({ ...value, [s.key]: lvl })} aria-label={`${s.label}: ${lvl}`} />
                    {lvl === 'change' ? 'view + change' : lvl}
                  </label>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// Invite someone (member = null) or change someone's role and permissions.
function MemberModal({ member, onClose, onSaved }) {
  const qc = useQueryClient()
  const isNew = !member
  const [f, setF] = useState({ email: '', name: '', role: member?.role ?? 'viewer', permissions: member?.permissions ?? presetFor('viewer') })
  const save = useMutation({
    mutationFn: () => (isNew ? inviteMember(f) : updateMember(member.id, { role: f.role, permissions: f.permissions })),
    onSuccess: (res) => { for (const k of ['team', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }); onSaved?.(res); onClose() },
  })
  const owner = f.role === 'owner'
  const pickRole = (role) => setF({ ...f, role, permissions: presetFor(role) }) // a role is the starting point; adjust below

  return (
    <Modal open onClose={onClose} title={isNew ? 'Invite someone' : `Permissions · ${member.name}`}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        {isNew && (
          <>
            <Input label="Email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            <Input label="Name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </>
        )}
        <Select label="Role (a starting point; adjust below)" value={f.role} onChange={(e) => pickRole(e.target.value)} options={TEAM_ROLES} />
        <div>
          <p className="mb-1 text-sm font-medium text-slate-700">What they may do:</p>
          <div className="rounded-lg border border-slate-200 px-3 py-1">
            <PermGrid value={f.permissions} disabled={owner} onChange={(permissions) => setF({ ...f, permissions })} />
          </div>
          {owner && <p className="mt-1 text-xs text-slate-500">Owners may use everything, and they manage the team.</p>}
        </div>
        {isNew && <p className="text-xs text-slate-500">They get an email with a one-time link (48 hours) to choose their password. Each sign-in, we email them a code.</p>}
        {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
        <div className="flex gap-2 pt-1">
          <Button type="submit" disabled={save.isPending}>{isNew ? 'Send invitation' : 'Save'}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  )
}

export default function Team() {
  const qc = useQueryClient()
  const { user } = useAuth()
  const refresh = () => { for (const k of ['team', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) }
  const [showOff, setShowOff] = useState(false)
  const [modal, setModal] = useState(null) // 'invite' | member being edited
  const [confirm, setConfirm] = useState(null) // { kind: 'off' | 'reset', member }
  const [link, setLink] = useState(null) // { name, token }: the invite or reset link, shown only on a test server without email
  const showLink = (res) => { if (res?.testToken) setLink({ name: res.name, token: res.testToken }) }

  const { data, isLoading } = useQuery({ queryKey: ['team'], queryFn: getTeam })
  const rows = (data ?? []).filter((m) => showOff || m.status !== 'off')
  const offCount = (data ?? []).filter((m) => m.status === 'off').length

  const act = useMutation({
    mutationFn: ({ kind, member }) => (kind === 'reset' ? resetMember(member.id) : setMemberOn(member.id, kind === 'on')),
    onSuccess: (res) => { refresh(); setConfirm(null); showLink(res) },
  })

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'role', label: 'Role', sortable: true },
    { key: 'may', label: 'May use', render: (m) => <span className="text-xs">{mayUse(m)}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (m) => <Badge status={m.status} /> },
    { key: 'lastSignIn', label: 'Last sign-in', sortable: true, render: (m) => <span className="whitespace-nowrap">{m.lastSignIn ? dateTime(m.lastSignIn) : 'not yet'}</span> },
    {
      key: 'actions', label: 'Actions',
      render: (m) => (m.email.toLowerCase() === user?.email?.toLowerCase() ? <span className="text-sm text-slate-400">you</span> : (
        <RowMenu label={`Actions for ${m.name}`} items={[
          { label: 'Permissions…', hint: 'Change their role and what they may see or change.', onClick: () => setModal(m) },
          m.status === 'off'
            ? { label: 'Turn on', hint: 'They can sign in again.', onClick: () => setConfirm({ kind: 'on', member: m }) }
            : { label: 'Turn off', hint: 'They are signed out and cannot sign in.', danger: true, onClick: () => setConfirm({ kind: 'off', member: m }) },
          { label: 'Reset', hint: 'Their password stops working and a new link is emailed.', onClick: () => setConfirm({ kind: 'reset', member: m }) },
        ]} />
      )),
    },
  ]

  const text = {
    off: ['Turn off', (m) => `${m.name} (${m.email}) is signed out everywhere and can't sign in until you turn them back on.`, true],
    on: ['Turn on', (m) => `${m.name} (${m.email}) can sign in again.`, false],
    reset: ['Reset', (m) => `${m.name}'s password stops working, and a new one-time link (48 hours) is emailed to ${m.email}.`, true],
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Role is a starting point; each person's permissions decide what they see (✎ = may change).</p>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={showOff} onChange={(e) => setShowOff(e.target.checked)} /> Show turned-off people{offCount ? ` (${offCount})` : ''}
          </label>
          <Button onClick={() => setModal('invite')}>Invite someone</Button>
        </div>
      </div>

      {link && (
        <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>Test server without email. The one-time link for {link.name} (48 hours):</p>
          <p className="mt-1 break-all font-mono text-xs">{window.location.origin}/login?token={link.token}</p>
          <button className="mt-1 text-xs underline" onClick={() => setLink(null)}>Hide</button>
        </div>
      )}

      <Card>
        <Table columns={columns} rows={rows} loading={isLoading} searchable={false} pageSize={50} emptyTitle="No team members" />
        {act.isError && <p role="alert" className="mt-2 text-sm text-red-600">{act.error.message}</p>}
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{rows.length} rows · click a heading to sort</span>
          <Button variant="secondary" onClick={() => saveFile('team.csv', toCsv(rows.map(({ permissions, ...r }) => ({ ...r, mayUse: mayUse({ ...r, permissions }) }))))}>Export CSV</Button>
        </div>
      </Card>

      {modal && <MemberModal key={modal === 'invite' ? 'new' : modal.id} member={modal === 'invite' ? null : modal} onClose={() => setModal(null)} onSaved={showLink} />}
      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => act.mutate(confirm)}
        loading={act.isPending}
        danger={confirm ? text[confirm.kind][2] : false}
        title={confirm ? `${text[confirm.kind][0]} · ${confirm.member.name}` : ''}
        message={confirm ? text[confirm.kind][1](confirm.member) : ''}
        confirmLabel={confirm ? text[confirm.kind][0] : ''}
      />
    </div>
  )
}
