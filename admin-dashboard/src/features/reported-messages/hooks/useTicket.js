import { useQuery } from '@tanstack/react-query'
import { getReportDetail } from '@/features/reported-messages/api'

// Opening a ticket is an audit entry, so it is never refetched in the background; saving a change updates the cache instead.
export function useTicket(id) {
  return useQuery({
    queryKey: ['report', id], queryFn: () => getReportDetail(id), gcTime: 0, refetchOnWindowFocus: false, staleTime: Infinity, retry: false,
  })
}
