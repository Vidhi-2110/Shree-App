import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { getAuditLog, getAuditPeople } from '@/features/audit-log/api'

// Newest first, 50 at a time; "Load more" asks the server for the next page with the same filters.
export const useAuditLog = (filters) => useInfiniteQuery({
  queryKey: ['audit-log', filters],
  queryFn: ({ pageParam }) => getAuditLog(filters, pageParam),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.nextCursor ?? undefined,
  placeholderData: (prev) => prev,
})
export const useAuditPeople = () => useQuery({ queryKey: ['audit-people'], queryFn: getAuditPeople })
