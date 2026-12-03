import { useMutation, useQueryClient } from '@tanstack/react-query'
import { publishTerms, saveSetting } from '@/features/settings/api'

// A saved setting refreshes the settings and the audit log (and anything else listed in extra).
function useRefreshing(mutationFn, options = {}, extra = []) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    ...options,
    onSuccess: (...args) => {
      for (const k of ['settings', 'audit-log', ...extra]) qc.invalidateQueries({ queryKey: [k] })
      options.onSuccess?.(...args)
    },
  })
}

// Call mutate({ value, reason }).
export const useSaveSetting = (cardKey, options, extraInvalidate) =>
  useRefreshing(({ value, reason }) => saveSetting(cardKey, value, reason), options, extraInvalidate)
export const usePublishTerms = (options) => useRefreshing(publishTerms, options)
