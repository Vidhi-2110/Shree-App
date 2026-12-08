import api, { call, USE_MOCK } from '@/lib/api'
import { fullLevels, presetFor } from '@/config/permissions'
import * as mock from '@/features/team/mock'

// Owners only (the server checks). A role is only a starting point; the permissions decide what the person may use.
const toMember = (m) => ({
  id: m.id, name: m.name, email: m.email, role: m.role, permissions: fullLevels(m.permissions), status: m.status,
  lastSignIn: m.last_login_at, inviteExpires: m.invite_expires_at,
  isProtected: m.protected, // a protected owner: only the server command can remove, turn off, demote or reset them
})
// What the server takes: view and change only (a screen left out is hidden), and nothing for an owner.
const given = (permissions) => Object.fromEntries(Object.entries(permissions).filter(([, level]) => level !== 'none'))
const same = (a, b) => JSON.stringify(fullLevels(a)) === JSON.stringify(fullLevels(b))
// An invite or a reset answers whether the temporary password was emailed; if not, the password itself, shown once.
const toAccess = (d, message) => ({ member: toMember(d.member), emailed: d.emailed, temporaryPassword: d.temporary_password, message })

export const getTeam = () => call(() => mock.getTeam(), () => api.get('/team'), (d) => d.items.map(toMember))
// data = { email, name, role, permissions }. Emails them their sign-in email and a temporary password (48 hours).
export const inviteMember = (data) => call(() => mock.inviteMember(data), () => api.post('/team/invite', {
  email: data.email.trim(), name: data.name.trim(), role: data.role,
  ...(data.role !== 'owner' && !same(data.permissions, presetFor(data.role)) && { permissions: given(data.permissions) }),
}), toAccess)
// data = { role, permissions }. The server takes one change at a time: a new role first (it starts from that role's
// preset), then the permissions if they differ from it. Owners have no permissions to send.
export async function updateMember(member, data) {
  if (USE_MOCK) return call(() => mock.updateMember(member.id, data))
  let saved = member
  if (data.role !== member.role) saved = await call(null, () => api.patch(`/team/${member.id}`, { role: data.role }), toMember)
  if (data.role !== 'owner' && !same(data.permissions, saved.permissions)) {
    saved = await call(null, () => api.patch(`/team/${member.id}`, { permissions: given(data.permissions) }), toMember)
  }
  return saved
}
// on: false turns their access off (signed out now; their tickets go back to unassigned); true turns it back on.
export const setMemberOn = (id, on) => call(() => mock.setMemberOn(id, on),
  () => api.patch(`/team/${id}`, { status: on ? 'active' : 'disabled' }), toMember)
// Their password and every session end; a new temporary password (48 hours) is emailed.
export const resetMember = (id) => call(() => mock.resetMember(id), () => api.post(`/team/${id}/reset`), toAccess)
