import api, { call, query } from '@/lib/api'
import * as mock from '@/features/audit-log/mock'

// Read only: nobody can edit or delete an entry. Newest first, 50 at a time.
// Field by field what changed, from the server's before and after (nested keys become "a.b"; only fields that differ).
const flat = (o, p = '') => Object.entries(o ?? {}).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v)
  ? flat(v, `${p}${k}.`) : [[`${p}${k}`, Array.isArray(v) ? v.join(', ') : v]]))
const shown = (v) => (v === null || v === undefined || v === '' ? '—' : v)
function changes(before, after) {
  const b = Object.fromEntries(flat(before)), a = Object.fromEntries(flat(after))
  return [...new Set([...Object.keys(b), ...Object.keys(a)])]
    .filter((k) => String(b[k] ?? '') !== String(a[k] ?? ''))
    .map((k) => ({ field: k.replace(/_/g, ' '), before: shown(b[k]), after: shown(a[k]) }))
}
const toEntry = (e) => ({
  id: e.id, at: e.created_at, who: e.admin_name ?? (e.admin_id ? 'A removed team member' : 'The server'), action: e.action,
  target: { type: e.target_type, id: e.target_id, userId: e.target_type === 'user' ? e.target_id : null },
  changes: changes(e.before, e.after), reason: e.reason ?? '', ip: e.ip ?? '',
})

// filters = { who (a team member's id), action (a code or a group), from, to } (India days, YYYY-MM-DD)
export const getAuditLog = (filters = {}, cursor) => call(() => mock.getAuditLog(filters), () => api.get('/audit', {
  params: query({ admin_id: filters.who, action: filters.action, from: filters.from, to: filters.to, cursor }),
}), (d) => ({ items: d.items.map(toEntry), nextCursor: d.next_cursor }))
// Everyone who has been on the team, for the Who filter: [{ value: id, label }]
export const getAuditPeople = () => call(() => mock.getAuditPeople(), () => api.get('/audit/people'),
  (d) => d.items.map((p) => ({ value: p.id, label: p.status === 'disabled' ? `${p.name} (removed)` : p.name })))
