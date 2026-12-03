import { useQuery } from '@tanstack/react-query'
import { getPassBuyer } from '@/features/plans/api'

export function usePassBuyer(userId) {
  return useQuery({ queryKey: ['user', userId], queryFn: () => getPassBuyer(userId) })
}
