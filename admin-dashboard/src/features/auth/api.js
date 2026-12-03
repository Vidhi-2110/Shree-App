// Sign-in and your own account (admin API B1). Only invited people can sign in: no public sign-up, no public reset.
// 1. signIn checks the password, then a 6-digit code is emailed (5 minutes, used once)
//    -> { loginToken, maskedEmail, testCode }. testCode is only sent by a test server without email.
// 2. confirmCode({ loginToken, code }) sets the session cookie -> the signed-in user.
// A temporary password (emailed when invited or reset; 48 hours) signs in the same way; then user.mustChangePassword
// is true and only "choose your password" works until it's done. Five failures lock the account for 15 minutes.
import api, { call, setCsrfToken } from '@/lib/api'
import * as mock from '@/features/auth/mock'

// The signed-in person as the screens use it. permissions lists only the screens they may open (view or change).
export const toUser = (admin) => ({
  id: admin.id, name: admin.name, email: admin.email, role: admin.role, permissions: admin.permissions,
  mustChangePassword: admin.must_change_password,
})

const session = (data) => { setCsrfToken(data.csrf_token); return toUser(data.admin) }
const codeSent = (data) => ({ loginToken: data.login_token, maskedEmail: data.sent_to, testCode: data.dev_code })

export const signIn = ({ email, password }) =>
  call(() => mock.signIn({ email, password }), () => api.post('/auth/login', { email, password }), codeSent)
export const resendCode = ({ loginToken }) =>
  call(() => mock.resendCode({ loginToken }), () => api.post('/auth/resend-otp', { login_token: loginToken }), codeSent)
export const confirmCode = ({ loginToken, code }) =>
  call(() => mock.confirmCode({ loginToken, code }),
    () => api.post('/auth/verify-otp', { login_token: loginToken, code }), session)
// Who is signed in, when the app opens: the user, or null when not signed in.
export async function getProfile() {
  try {
    return await call(() => mock.getProfile(), () => api.get('/account/profile'), session)
  } catch (error) {
    if (error.status === 401) return null
    throw error
  }
}
export const signOut = () => call(() => mock.signOut(), () => api.post('/auth/logout'), () => null)
// The current password (after a temporary one: the emailed password) and a new one: 12+ characters, not a common one,
// not containing your email's name. Every other session of yours is signed out.
export const changePassword = ({ currentPassword, newPassword }) =>
  call(() => mock.changePassword({ currentPassword, newPassword }),
    () => api.post('/account/change-password', { current_password: currentPassword, new_password: newPassword }),
    () => null)
// Your own name (1–60 characters); the email is your sign-in and can't change. -> the signed-in user.
export const updateProfile = ({ name }) =>
  call(() => mock.updateProfile({ name }), () => api.patch('/account/profile', { name }), session)
