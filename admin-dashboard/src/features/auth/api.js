// All API calls for sign-in and your own account. Only invited people can sign in: no public sign-up, no public password reset.
// 1. signIn checks the password, then a 6-digit code is emailed (5 minutes, used once). -> { maskedEmail, testCode? }
//    testCode is only sent by a test server without email, so the page can show it.
// 2. confirmCode -> { token, user: { name, email, role, permissions } }
// Repeated failures lock the account for a while. Every sign-in and failed sign-in is in the audit log.
import api, { call } from '@/lib/api'
import * as mock from '@/features/auth/mock'

export const signIn = (credentials) => call(() => mock.signIn(credentials), () => api.post('/auth/login', credentials))
export const resendCode = ({ email }) => call(() => mock.resendCode({ email }), () => api.post('/auth/code/resend', { email }))
export const confirmCode = (data) => call(() => mock.confirmCode(data), () => api.post('/auth/code', data))
// The emailed invite (or reset) link carries the token. Name and a new password of 12+ characters.
export const setupAccount = (data) => call(() => mock.setupAccount(data), () => api.post('/auth/setup', data))
// Under your name: the current password and a new one (12+ characters).
export const changePassword = (data) => call(() => mock.changePassword(data), () => api.put('/auth/password', data))
// Your own profile: only the name can be changed. data = { name } -> { name, email }
export const updateProfile = (data) => call(() => mock.updateProfile(data), () => api.put('/auth/profile', data))
