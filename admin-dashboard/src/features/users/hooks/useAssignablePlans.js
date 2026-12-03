import { useQuery } from '@tanstack/react-query'
import { getAssignablePlans } from '@/features/users/api'

// The plans a complimentary pass can be. Only loaded when the dialog needs them (enabled).
export function useAssignablePlans(enabled) {
  return useQuery({ queryKey: ['plans', 'for-users'], queryFn: getAssignablePlans, enabled })
}
