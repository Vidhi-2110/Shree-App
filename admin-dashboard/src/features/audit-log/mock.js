// Mock only: the audit log, read from the shared in-memory database. Other features add entries with addAudit().
import { db } from '@/lib/mock/db'

const nameOf = (id) => db.team.find((m) => String(m.id) === String(id))?.name
const actionOk = (code, wanted) => !wanted || code === wanted || code.startsWith(`${wanted}.`)

// filters = { who (a team member's id), action (a code or a group), from, to }. Newest first.
export const getAuditLog = (filters = {}) => ({
  items: db.auditLog
    .filter((e) => (!filters.who || e.who === nameOf(filters.who)) && actionOk(e.action, filters.action)
      && (!filters.from || e.at.slice(0, 10) >= filters.from) && (!filters.to || e.at.slice(0, 10) <= filters.to))
    .sort((a, b) => b.at.localeCompare(a.at)),
  nextCursor: null,
})

// Everyone who has been on the team, for the Who filter.
export const getAuditPeople = () => db.team.map((m) => ({ value: m.id, label: m.status === 'disabled' ? `${m.name} (removed)` : m.name }))
