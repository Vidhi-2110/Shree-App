import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { levelOf } from '@/lib/permissions'
import { getDashboard } from '@/features/dashboard/api'

// The profit tile needs Revenue: view, so only people who have it ask the server for revenue.
export function useDashboard(params) {
  const { user } = useAuth()
  const withRevenue = levelOf(user, 'revenue') !== 'none'
  return useQuery({
    queryKey: ['dashboard', params, withRevenue],
    queryFn: () => getDashboard(params, withRevenue),
    placeholderData: (prev) => prev, // keep the old numbers on screen while filters reload
  })
}
