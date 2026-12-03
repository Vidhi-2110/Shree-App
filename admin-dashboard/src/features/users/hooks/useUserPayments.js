import { useQuery } from '@tanstack/react-query'
import { getUserPayments } from '@/features/users/api'

// Only loaded for people who may see Revenue (the server checks too).
export function useUserPayments(id, enabled) {
  return useQuery({ queryKey: ['user', id, 'payments'], queryFn: () => getUserPayments(id), enabled })
}
