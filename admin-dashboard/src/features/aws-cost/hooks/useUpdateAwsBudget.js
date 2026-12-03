import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateAWSBudget } from '@/features/aws-cost/api'

export function useUpdateAwsBudget(env) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => updateAWSBudget(env, data),
    onSuccess: () => { for (const k of ['aws-cost', 'settings', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}
