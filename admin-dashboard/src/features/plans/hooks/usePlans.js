import { useQuery } from '@tanstack/react-query'
import { getPlans } from '@/features/plans/api'

export function usePlans(market) {
  return useQuery({ queryKey: ['plans', market], queryFn: () => getPlans({ market }), placeholderData: (prev) => prev })
}
