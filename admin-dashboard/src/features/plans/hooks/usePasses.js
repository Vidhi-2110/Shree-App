import { useQuery } from '@tanstack/react-query'
import { getPasses } from '@/features/plans/api'

export function usePasses(params) {
  return useQuery({ queryKey: ['passes', params], queryFn: () => getPasses(params), placeholderData: (prev) => prev })
}
