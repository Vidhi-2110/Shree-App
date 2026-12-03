import api, { call, USE_MOCK } from '@/lib/api'
import { saveFile } from '@/lib/file'
import * as mock from '@/features/downloads/mock'

// CSV files for the chosen market and dates. No chat text or full emails. 20 an hour per person; every download is in the audit log.
// getDownloadInfo -> { through: 'YYYY-MM-DD' (newest day with data), used: downloads in the last hour, limit }
export const getDownloadInfo = () => call(() => mock.getDownloadInfo(), () => api.get('/downloads/info'))

// id: a report id from config/constants.js. params = { market: 'all' | 'india' | 'overseas', from, to } (YYYY-MM-DD)
// The real backend answers GET /downloads/:id?market=&from=&to= with the CSV file, checks access, and audits it.
export async function downloadReport(id, params) {
  if (USE_MOCK) return mock.downloadReport(id, params)
  const { data } = await api.get(`/downloads/${id}`, { params, responseType: 'blob' })
  return saveFile(`${id}-${params.from}-to-${params.to}.csv`, data)
}
