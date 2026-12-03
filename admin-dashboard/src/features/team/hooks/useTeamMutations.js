import { useMutation, useQueryClient } from '@tanstack/react-query'
import { inviteMember, resetMember, setMemberOn, updateMember } from '@/features/team/api'

// A team change also changes the audit log (and who a ticket can be assigned to).
function useTeamMutation(mutationFn, options = {}) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    ...options,
    onSuccess: (...args) => {
      for (const k of ['team', 'audit-log', 'report-assignees']) qc.invalidateQueries({ queryKey: [k] })
      options.onSuccess?.(...args)
    },
  })
}

export const useSaveMember = (member, options) =>
  useTeamMutation((f) => (member ? updateMember(member.id, { role: f.role, permissions: f.permissions }) : inviteMember(f)), options)
export const useMemberAction = (options) =>
  useTeamMutation(({ kind, member }) => (kind === 'reset' ? resetMember(member.id) : setMemberOn(member.id, kind === 'on')), options)
