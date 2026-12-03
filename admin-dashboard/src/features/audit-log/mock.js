// Mock only: the audit log, read from the shared in-memory database. Other features add entries with addAudit().
import { db } from '@/lib/mock/db'

// filters = { who, action (a code), from, to } (dates are YYYY-MM-DD). Newest first.
export const getAuditLog = (filters = {}) => db.auditLog
  .filter((e) => (!filters.who || e.who === filters.who) && (!filters.action || e.action === filters.action)
    && (!filters.from || e.at.slice(0, 10) >= filters.from) && (!filters.to || e.at.slice(0, 10) <= filters.to))
  .sort((a, b) => b.at.localeCompare(a.at))

// The names the Who filter offers: everyone on the team and everyone already in the log.
export const getAuditPeople = () => [...new Set([...db.team.map((m) => m.name), ...db.auditLog.map((e) => e.who)])]
