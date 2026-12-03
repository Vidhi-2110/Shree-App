import { useInfiniteQuery } from '@tanstack/react-query'
import { getUsers } from '@/features/users/api'

// The users found, a page of 50 at a time; "Load more" asks the server for the next page.
export function useUsers(params) {
  return useInfiniteQuery({
    queryKey: ['users', params],
    queryFn: ({ pageParam }) => getUsers(params, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: (prev) => prev, // keep the old rows on screen while a filter reloads
  })
}
