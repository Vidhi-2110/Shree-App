import { useInfiniteQuery } from '@tanstack/react-query'
import { getReportedMessages } from '@/features/reported-messages/api'

// The tickets, newest first, 50 at a time; "Load more" asks the server for the next page.
export function useReports(params) {
  return useInfiniteQuery({
    queryKey: ['reported-messages', params],
    queryFn: ({ pageParam }) => getReportedMessages(params, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: (prev) => prev,
  })
}
