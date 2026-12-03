import { useQuery } from '@tanstack/react-query'
import { getReportedMessages } from '@/features/reported-messages/api'

export function useReports(params) {
  return useQuery({ queryKey: ['reported-messages', params], queryFn: () => getReportedMessages(params), placeholderData: (prev) => prev })
}
