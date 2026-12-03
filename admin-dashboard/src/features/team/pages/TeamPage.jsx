import { useState } from 'react'
import Button from '@/components/ui/Button'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { useTeam } from '@/features/team/hooks/useTeam'
import { useMemberAction } from '@/features/team/hooks/useTeamMutations'
import TeamTable from '@/features/team/components/TeamTable'
import MemberDialog from '@/features/team/components/MemberDialog'
import TeamActionDialog from '@/features/team/components/TeamActionDialog'
import AccessNotice from '@/features/team/components/AccessNotice'

// Who is on the team and what they may use. Owners only.
export default function TeamPage() {
  const { user } = useAuth()
  const query = useTeam()
  const [showOff, setShowOff] = useState(false)
  const [dialog, setDialog] = useState(null) // 'invite' | the member being edited
  const [confirm, setConfirm] = useState(null) // { kind: 'off' | 'on' | 'reset', member }
  const [access, setAccess] = useState(null) // the last invite or reset: { member, emailed, temporaryPassword, message }
  const act = useMemberAction({ onSuccess: (res, { kind }) => { setConfirm(null); if (kind === 'reset') setAccess(res) } })

  return (
    <QueryBoundary query={query} isEmpty={(d) => !d.length} emptyTitle="No team members">
      {(data) => {
        const rows = data.filter((m) => showOff || m.status !== 'disabled')
        const offCount = data.filter((m) => m.status === 'disabled').length
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500">Role is a starting point; each person&apos;s permissions decide what they see (✎ = may change).</p>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input type="checkbox" checked={showOff} onChange={(e) => setShowOff(e.target.checked)} /> Show turned-off people{offCount ? ` (${offCount})` : ''}
                </label>
                <Button onClick={() => setDialog('invite')}>Invite someone</Button>
              </div>
            </div>
            {access && <AccessNotice access={access} onHide={() => setAccess(null)} />}
            <TeamTable rows={rows} me={user?.email} error={act.isError ? act.error : null} onEdit={setDialog} onAction={(kind, member) => setConfirm({ kind, member })} />
            {dialog && <MemberDialog key={dialog === 'invite' ? 'new' : dialog.id} member={dialog === 'invite' ? null : dialog} onClose={() => setDialog(null)} onSaved={setAccess} />}
            <TeamActionDialog confirm={confirm} loading={act.isPending} onConfirm={act.mutate} onClose={() => setConfirm(null)} />
          </div>
        )
      }}
    </QueryBoundary>
  )
}
