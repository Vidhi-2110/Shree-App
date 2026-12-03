// Mock only: the real backend records audit entries itself (who, when and from which IP), and nobody can edit or delete them.
import { db, nextId } from '@/lib/mock/db'

const MOCK_IP = '103.21.58.14'

// action: a code from config/audit.js. target: { type, id, userId? }. changes: [{ field, before, after }].
export function addAudit(action, target = {}, { changes = [], reason = '', who } = {}) {
  let name = who ?? 'Admin'
  if (!who) { try { name = JSON.parse(localStorage.getItem('auth'))?.user?.name || name } catch { /* ignore */ } }
  db.auditLog.push({ id: nextId(db.auditLog), at: new Date().toISOString(), who: name, action, target, changes, reason: reason.trim(), ip: MOCK_IP })
}

// Field by field, before to after, for two plain objects (nested keys become "a.b"). Only fields that changed.
const flat = (o, p = '') => Object.entries(o ?? {}).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v)
  ? flat(v, `${p}${k}.`) : [[`${p}${k}`, Array.isArray(v) ? v.join(', ') : v]]))
export const shown = (v) => (typeof v === 'string' && v.startsWith('data:') ? '(picture)' : v === null || v === undefined || v === '' ? '—' : v)
export const diff = (before, after) => {
  const b = Object.fromEntries(flat(before))
  return flat(after).filter(([k, v]) => String(b[k] ?? '') !== String(v ?? ''))
    .map(([k, v]) => ({ field: k.replace(/([A-Z])/g, ' $1').toLowerCase(), before: shown(b[k]), after: shown(v) }))
}
// A list of "nothing -> value" changes, for something that was just created.
export const fresh = (fields) => Object.entries(fields).map(([field, after]) => ({ field, before: '—', after: shown(after) }))
