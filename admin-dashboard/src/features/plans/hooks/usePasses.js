import { useInfiniteQuery } from '@tanstack/react-query'
import { getPasses } from '@/features/plans/api'

// Every pass, newest first, 100 at a time; "Load more" asks the server for the next page.
export function usePasses(params) {
  return useInfiniteQuery({
    queryKey: ['passes', params],
    queryFn: ({ pageParam }) => getPasses(params, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: (prev) => prev,
  })
}
