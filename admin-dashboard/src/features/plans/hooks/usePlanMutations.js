import { useMutation, useQueryClient } from '@tanstack/react-query'
import { changePlan, createPlan, planAction, setPlanStores } from '@/features/plans/api'

// Every plan change refreshes the plans (and the lists that offer them) and the audit log. Each answers { plan, message }.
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
export const usePlanAction = () => useRefreshingMutation(({ id, action, reason }) => planAction(id, action, reason))
