import api, { call, USE_MOCK } from '@/lib/api'
import { marketParam } from '@/lib/adapt'
import { saveFile } from '@/lib/file'
import * as mock from '@/features/downloads/mock'

// CSV files for the chosen market and dates, made by the server on the spot. No chat text or full emails. The server
// lists only the reports this person may download, allows 20 an hour, and puts every download in the audit log.
// getDownloadInfo -> { reports: [{ id, name }], through: 'YYYY-MM-DD' (today, India time), used: this hour, limit }
export const getDownloadInfo = () => call(() => mock.getDownloadInfo(), () => api.get('/exports'), (d) => ({
  reports: d.items.map((r) => ({ id: r.report_type, name: r.title })), through: d.data_through, used: d.used_this_hour, limit: d.per_hour,
}))

const fileName = (disposition) => /filename="([^"]+)"/.exec(disposition ?? '')?.[1]

// id: a report from getDownloadInfo. params = { market: 'all' | 'india' | 'overseas', from, to } (YYYY-MM-DD)
export async function downloadReport(id, params) {
  if (USE_MOCK) return mock.downloadReport(id, params)
  const { data, headers } = await api.get(`/exports/${id}`, {
    params: { market: marketParam(params.market), from: params.from, to: params.to }, responseType: 'blob',
  })
  saveFile(fileName(headers['content-disposition']) ?? `shree-${id}-${params.from}-${params.to}.csv`, data)
}
