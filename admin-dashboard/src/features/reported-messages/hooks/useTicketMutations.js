import { useMutation, useQueryClient } from '@tanstack/react-query'
import { reopenReport, updateReport } from '@/features/reported-messages/api'

// After a change, the ticket in the cache is replaced with the saved one (no new audit entry), and the list and audit log refresh.
function useTicketMutation(mutationFn, id) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (updated) => {
      qc.setQueryData(['report', id], updated)
      for (const k of ['reported-messages', 'audit-log']) qc.invalidateQueries({ queryKey: [k] })
    },
  })
}

export const useUpdateTicket = (id) => useTicketMutation((data) => updateReport(id, data), id)
export const useReopenTicket = (id) => useTicketMutation((data) => reopenReport(id, data), id)
