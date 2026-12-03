import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateProfile } from '@/features/auth/api'

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => { for (const k of ['team', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}
