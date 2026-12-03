import { useQuery } from '@tanstack/react-query'
import { getModels, getPlans } from '@/features/plans/api'

export function usePlans(market) {
  return useQuery({ queryKey: ['plans', market], queryFn: () => getPlans(market), placeholderData: (prev) => prev })
}

// The approved reply models. The server lists them for people who may see Settings; without that the list is empty
// and a plan form keeps the plan's current model.
export function useModels() {
  const q = useQuery({ queryKey: ['models'], queryFn: getModels, retry: false, staleTime: 5 * 60_000 })
  return q.data ?? []
}
