import { useQuery } from '@tanstack/react-query'
import { getAWSCost } from '@/features/aws-cost/api'

export function useAwsCost(params) {
  return useQuery({
    queryKey: ['aws-cost', params],
    queryFn: () => getAWSCost(params),
    placeholderData: (prev) => prev, // keep the old numbers on screen while the environment or month changes
  })
}
