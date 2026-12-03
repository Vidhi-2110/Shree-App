import { useQuery } from '@tanstack/react-query'
import { getAIUsage } from '@/features/ai-usage/api'

export function useAiUsage(params) {
  return useQuery({
    queryKey: ['ai-usage', params],
    queryFn: () => getAIUsage(params),
    placeholderData: (prev) => prev, // keep the old numbers on screen while filters reload
  })
}
