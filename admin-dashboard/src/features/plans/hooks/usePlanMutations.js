import { useMutation, useQueryClient } from '@tanstack/react-query'
import { changePlan, createPlan, planAction, setPlanStores } from '@/features/plans/api'

// Every plan change refreshes the plans list and the audit log.
function useRefreshingMutation(mutationFn) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => { for (const k of ['plans', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}

export const useCreatePlan = () => useRefreshingMutation(createPlan)
export const useChangePlan = () => useRefreshingMutation(({ id, data }) => changePlan(id, data))
export const useSetPlanStores = () => useRefreshingMutation(({ id, data }) => setPlanStores(id, data))
export const usePlanAction = () => useRefreshingMutation(({ id, action }) => planAction(id, action))
