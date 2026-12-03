import api, { call } from '@/lib/api'
import * as mock from '@/features/team/mock'

// Owners only (the backend must check). A role is only a starting point; the permissions decide what the person may use.
export const getTeam = () => call(() => mock.getTeam(), () => api.get('/team'))
// data = { email, name, role, permissions }. The email carries a one-time link (48 hours) to choose a password.
export const inviteMember = (data) => call(() => mock.inviteMember(data), () => api.post('/team/invite', data))
// data = { role?, permissions? }
export const updateMember = (id, data) => call(() => mock.updateMember(id, data), () => api.patch(`/team/${id}`, data))
// on: true turns the person back on, false turns them off (they are signed out and cannot sign in)
export const setMemberOn = (id, on) => call(() => mock.setMemberOn(id, on), () => api.post(`/team/${id}/${on ? 'on' : 'off'}`))
// The password stops working and a new one-time link (48 hours) is emailed.
export const resetMember = (id) => call(() => mock.resetMember(id), () => api.post(`/team/${id}/reset`))
