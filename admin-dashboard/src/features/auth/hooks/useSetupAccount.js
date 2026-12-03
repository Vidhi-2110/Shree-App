import { useMutation } from '@tanstack/react-query'
import { setupAccount } from '@/features/auth/api'

// Sets the name and password from an invite or reset link.
export function useSetupAccount() {
  return useMutation({ mutationFn: setupAccount })
}
