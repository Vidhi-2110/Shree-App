import { useQuery } from '@tanstack/react-query'
import { getPlanChoices } from '@/features/users/api'

// The plans, for the plan filter and a complimentary pass. Needs Plans: view; without it the list is just empty.
export function usePlanChoices() {
  const q = useQuery({ queryKey: ['plans', 'choices'], queryFn: getPlanChoices, retry: false, staleTime: 60_000 })
  return q.data ?? []
}
