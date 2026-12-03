import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { downloadReport, getDownloadInfo } from '@/features/downloads/api'

export const useDownloadInfo = () => useQuery({ queryKey: ['download-info'], queryFn: getDownloadInfo })

// options: { onSuccess, onError } from the page, to show the result next to the report.
export function useDownload(options) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, params }) => downloadReport(id, params),
    ...options,
    onSettled: () => { for (const k of ['download-info', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}
