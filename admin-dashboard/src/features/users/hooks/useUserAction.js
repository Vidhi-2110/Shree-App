import { useMutation, useQueryClient } from '@tanstack/react-query'
import { userAction } from '@/features/users/api'

// Runs one support action on a user, then refreshes everything it can change.
export function useUserAction(userId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ action, payload }) => userAction(userId, action, payload),
    onSuccess: () => { for (const k of ['user', 'users', 'passes', 'plans', 'revenue', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}
