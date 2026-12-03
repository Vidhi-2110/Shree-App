import { useQuery } from '@tanstack/react-query'
import { getDashboard } from '@/features/dashboard/api'

export function useDashboard(params) {
  return useQuery({
    queryKey: ['dashboard', params],
    queryFn: () => getDashboard(params),
    placeholderData: (prev) => prev, // keep the old numbers on screen while filters reload
  })
}
