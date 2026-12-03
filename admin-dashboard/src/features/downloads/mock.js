// Mock only: CSV reports built from the shared mock data. No chat text and no full emails anywhere.
import { db, seeds, ticketScope } from '@/lib/mock/db'
import { addAudit, fresh } from '@/lib/mock/audit'
import { buildRevenue } from '@/lib/mock/revenue'
import { toCsv, saveFile } from '@/lib/file'
import { DOWNLOAD_LIMIT, DOWNLOAD_REPORTS } from '@/config/constants'
import { BUILDERS, lastDataDay } from '@/features/downloads/reports'

const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const recent = () => db.downloadLog.filter((t) => Date.now() - t < 36e5)

export const getDownloadInfo = () => ({ through: lastDataDay(seeds.dashboard), used: recent().length, limit: DOWNLOAD_LIMIT })

// Builds the file in the browser, like the real backend would stream it.
export async function downloadReport(id, params) {
  const report = DOWNLOAD_REPORTS.find((r) => r.id === id)
  await delay(300)
  db.downloadLog = recent()
  if (db.downloadLog.length >= DOWNLOAD_LIMIT) throw new Error(`You have reached ${DOWNLOAD_LIMIT} downloads in the last hour. Try again later.`)
  const rows = BUILDERS[id]({ ...params, onlyAssignedTo: ticketScope() }, { ...seeds, buildRevenue, db })
  if (!rows.length) throw new Error('There is nothing in those dates for this market.')
  db.downloadLog.push(Date.now())
  addAudit('download', { type: 'report file', id }, { changes: fresh({ report: report.name, market: params.market, from: params.from, to: params.to, rows: rows.length }) })
  saveFile(`${id}-${params.from}-to-${params.to}.csv`, toCsv(rows))
  return { rows: rows.length }
}
