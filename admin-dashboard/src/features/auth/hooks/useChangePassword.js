import { useMutation, useQueryClient } from '@tanstack/react-query'
import { changePassword } from '@/features/auth/api'

export function useChangePassword() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: changePassword,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['audit-log'] }),
  })
}
