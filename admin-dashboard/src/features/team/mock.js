// Mock only: the team, answered from the shared in-memory database, with the server's rules.
import { db, nextId, clone, temporaryPassword } from '@/lib/mock/db'
import { addAudit, diff, fresh } from '@/lib/mock/audit'
import { TEAM_ROLES, fullLevels } from '@/config/permissions'

// Never send the password to the screen.
const teamView = ({ password, temporaryUntil, ...m }) => ( // eslint-disable-line no-unused-vars
  { ...m, inviteExpires: m.status === 'invited' && temporaryUntil ? new Date(temporaryUntil).toISOString() : null })
const member = (id) => db.team.find((x) => x.id === id)
const activeOwners = () => db.team.filter((m) => m.role === 'owner' && m.status === 'active').length
const keepAnOwner = (m) => { if (m.role === 'owner' && m.status === 'active' && activeOwners() <= 1) throw new Error('The team needs at least one active owner.') }
// A protected owner (made by the server command) is changed only on the server, as the server says (`protected_owner`).
const notProtected = (m) => { if (m.isProtected) throw new Error('This owner is protected: only a command on the server can change them.') }
// Nothing is emailed in mock mode, so the temporary password is always shown, as when the email didn't go out.
const access = (m, message) => ({ member: teamView(m), emailed: false, temporaryPassword: m.password, message })

export const getTeam = () => clone(db.team.map(teamView))

export function inviteMember({ email, name, role, permissions }) {
  if (!TEAM_ROLES.includes(role)) throw new Error('Choose a role.')
  if (db.team.some((m) => m.email.toLowerCase() === email.trim().toLowerCase())) throw new Error('This person is already on the team.')
  const m = { id: nextId(db.team), name: name.trim(), email: email.trim(), role, lastSignIn: null, permissions: fullLevels(role === 'owner' ? {} : permissions) }
  temporaryPassword(m)
  db.team.push(m)
  addAudit('admin.invite', { type: 'admin', id: m.id }, { changes: fresh({ email: m.email, role }) })
  return access(m, 'Invite ready. Send them the temporary password below privately; it works for 48 hours.')
}

export function updateMember(id, { role, permissions }) {
  const m = member(id)
  if (role !== 'owner') { notProtected(m); keepAnOwner(m) }
  const was = { role: m.role, ...m.permissions }
  Object.assign(m, { role, permissions: fullLevels(role === 'owner' ? {} : permissions) })
  addAudit('admin.change', { type: 'admin', id }, { changes: diff(was, { role: m.role, ...m.permissions }) })
  return teamView(m)
}

export function setMemberOn(id, on) {
  const m = member(id)
  if (!on) { notProtected(m); keepAnOwner(m) }
  if (on && !m.lastSignIn && m.status !== 'invited') throw new Error('They have no password yet: reset their access to email them one.')
  const was = m.status
  m.status = on ? (m.lastSignIn ? 'active' : 'invited') : 'disabled'
  addAudit('admin.change', { type: 'admin', id }, { changes: [{ field: 'status', before: was, after: m.status }] })
  return teamView(m)
}

export function resetMember(id) {
  const m = member(id)
  notProtected(m)
  keepAnOwner(m)
  const was = m.status
  temporaryPassword(m) // the old password stops working
  addAudit('admin.reset', { type: 'admin', id }, { changes: [{ field: 'status', before: was, after: 'invited' }] })
  return access(m, 'Access reset. Send them the temporary password below privately; their old password no longer works.')
}
