import { useQuery } from '@tanstack/react-query'
import { getUsers } from '@/features/users/api'

export function useUsers(params) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: () => getUsers(params),
    placeholderData: (prev) => prev, // keep the old rows on screen while a filter reloads
  })
}
