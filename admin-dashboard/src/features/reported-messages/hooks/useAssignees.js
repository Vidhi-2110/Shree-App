import { useQuery } from '@tanstack/react-query'
import { getAssignees } from '@/features/reported-messages/api'

export function useAssignees() {
  return useQuery({ queryKey: ['report-assignees'], queryFn: getAssignees })
}
