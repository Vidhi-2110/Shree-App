import { useQuery } from '@tanstack/react-query'
import { getUserUsage } from '@/features/users/api'

// period: today | 7d | 30d | all
export function useUserUsage(id, period) {
  return useQuery({ queryKey: ['user', id, 'usage', period], queryFn: () => getUserUsage(id, period), placeholderData: (prev) => prev })
}
