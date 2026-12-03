// Mock only: CSV reports built from the shared mock data, with the server's report names and rules. No chat text and no
// full emails anywhere.
import { db, myId, seeds, ticketScope } from '@/lib/mock/db'
import { addAudit, fresh } from '@/lib/mock/audit'
import { buildRevenue } from '@/lib/mock/revenue'
import { isOwner, levelOf } from '@/lib/permissions'
import { toCsv, saveFile } from '@/lib/file'
import { BUILDERS, lastDataDay } from '@/features/downloads/reports'

const PER_HOUR = 20
// The server's reports: each needs view of the screen it comes from; screen null = owners only.
const REPORTS = [
  { id: 'signups', name: 'Signups and activity per day', screen: 'dashboard' },
  { id: 'users', name: 'Users who signed up (masked emails)', screen: 'users' },
  { id: 'retention', name: 'Weekly retention', screen: 'dashboard' },
  { id: 'quality', name: 'Reply quality per day', screen: 'ai_usage' },
  { id: 'ai_cost', name: 'AI cost per day, purpose and model', screen: 'ai_usage' },
  { id: 'payments', name: 'Payments: GST, fees and net per order', screen: 'revenue' },
  { id: 'profit_loss', name: 'Profit and loss per month', screen: 'revenue' },
  { id: 'reported_messages', name: 'Reported messages (no text)', screen: 'reports' },
  { id: 'data_requests', name: 'Deletion and data requests (DPDP)', screen: null },
  { id: 'consents', name: 'Consents accepted', screen: null },
  { id: 'audit_log', name: 'Admin audit log', screen: 'audit' },
]
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const recent = () => db.downloadLog.filter((t) => Date.now() - t < 36e5)
const mayDownload = (report) => {
  const member = db.team.find((m) => m.id === myId())
  return report.screen ? levelOf(member, report.screen) !== 'none' : isOwner(member)
}

export const getDownloadInfo = () => ({
  reports: REPORTS.filter(mayDownload).map(({ id, name }) => ({ id, name })), through: lastDataDay(seeds.dashboard), used: recent().length, limit: PER_HOUR,
})

// Builds the file in the browser, as the server makes it on the spot.
export async function downloadReport(id, params) {
  await delay(300)
  db.downloadLog = recent()
  if (db.downloadLog.length >= PER_HOUR) throw new Error('20 downloads an hour. Please try again later.')
  const rows = BUILDERS[id]({ ...params, onlyAssignedTo: ticketScope() }, { ...seeds, buildRevenue, db })
  db.downloadLog.push(Date.now())
  addAudit('export.download', { type: 'export', id }, { changes: fresh({ market: params.market, from: params.from, to: params.to, rows: rows.length }) })
  saveFile(`shree-${id}-${params.market}-${params.from}-${params.to}.csv`, toCsv(rows))
}
