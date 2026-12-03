import { useQuery } from '@tanstack/react-query'
import { getUser } from '@/features/users/api'

export function useUser(id) {
  return useQuery({ queryKey: ['user', id], queryFn: () => getUser(id), retry: false })
}
