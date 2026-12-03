import { useMutation, useQueryClient } from '@tanstack/react-query'
import { passAction } from '@/features/plans/api'

// Extend, give a complimentary pass, end the live pass or refund, then refresh everything it can change.
export function usePassAction(userId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ action, payload }) => passAction(userId, action, payload),
    onSuccess: () => { for (const k of ['user', 'users', 'passes', 'plans', 'revenue', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}
