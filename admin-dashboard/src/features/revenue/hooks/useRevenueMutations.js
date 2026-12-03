import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addCost, deleteCost, setRate } from '@/features/revenue/api'

// Adding or deleting a cost and setting a rate all refresh the screen and the audit log.
function useRefreshingMutation(mutationFn) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => { for (const k of ['revenue', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}

export const useAddCost = () => useRefreshingMutation(addCost)
export const useDeleteCost = () => useRefreshingMutation(deleteCost)
export const useSetRate = () => useRefreshingMutation(setRate)
