// Mock only: the team, answered from the shared in-memory database.
import { db, nextId, randomToken, clone } from '@/lib/mock/db'
import { addAudit, diff, fresh } from '@/lib/mock/audit'
import { TEAM_ROLES } from '@/config/permissions'

// Never send the password or the invite token to the screen.
const teamView = ({ password, inviteToken, inviteExpires, ...m }) => m // eslint-disable-line no-unused-vars
const member = (id) => db.team.find((x) => x.id === id)

export const getTeam = () => clone(db.team.map(teamView))

export function inviteMember({ email, name, role, permissions }) {
  if (!TEAM_ROLES.includes(role)) throw new Error('Choose a role.')
  if (db.team.some((m) => m.email.toLowerCase() === email.toLowerCase())) throw new Error('That email is already on the team.')
  const m = { id: nextId(db.team), name: name.trim(), email: email.trim(), role, status: 'invited', lastSignIn: null, permissions, password: null, inviteToken: randomToken('iv'), inviteExpires: Date.now() + 48 * 36e5 }
  db.team.push(m)
  addAudit('invite', { type: 'team', id: m.id }, { changes: fresh({ email: m.email, role }) })
  return { ...teamView(m), testToken: m.inviteToken } // testToken: only a test server without email returns it
}

export function updateMember(id, data) {
  const m = member(id)
  const was = { role: m.role, ...m.permissions }
  Object.assign(m, data)
  addAudit('change-permissions', { type: 'team', id }, { changes: diff(was, { role: m.role, ...m.permissions }) })
  return teamView(m)
}

export function setMemberOn(id, on) {
  const m = member(id)
  const was = m.status
  m.status = on ? (m.lastSignIn ? 'active' : 'invited') : 'off'
  addAudit(on ? 'turn-on' : 'turn-off', { type: 'team', id }, { changes: [{ field: 'status', before: was, after: m.status }] })
  return teamView(m)
}

export function resetMember(id) {
  const m = member(id)
  const was = m.status
  m.status = 'invited'; m.password = null // the old password stops working
  m.inviteToken = randomToken('rs'); m.inviteExpires = Date.now() + 48 * 36e5
  addAudit('reset-password', { type: 'team', id }, { changes: [{ field: 'status', before: was, after: 'invited' }] })
  return { ...teamView(m), testToken: m.inviteToken }
}
