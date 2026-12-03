import { useQuery } from '@tanstack/react-query'
import { getRevenue } from '@/features/revenue/api'

export function useRevenue(params) {
  return useQuery({
    queryKey: ['revenue', params],
    queryFn: () => getRevenue(params),
    placeholderData: (prev) => prev, // keep the old numbers on screen while the market or month changes
  })
}
