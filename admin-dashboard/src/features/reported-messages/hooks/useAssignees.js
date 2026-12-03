import { useQuery } from '@tanstack/react-query'
import { getAssignees } from '@/features/reported-messages/api'

// Only people who may change reports can load this list (the server checks), so it is only asked for then.
export function useAssignees(enabled) {
  return useQuery({ queryKey: ['report-assignees'], queryFn: getAssignees, enabled })
}
