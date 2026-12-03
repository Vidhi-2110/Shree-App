import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useChangePassword } from '@/features/auth/hooks/useChangePassword'
import AuthCard from '@/features/auth/components/AuthCard'
import PasswordInput from '@/features/auth/components/PasswordInput'

const linkBtn = 'text-sm text-indigo-600 hover:underline'

// After signing in with the emailed temporary password, this is the only screen until you choose your own: nothing else
// works on the server until then (403 password_change_required). The temporary password stops working once it's done.
export default function ChoosePasswordStep() {
  const { user, updateUser, logout } = useAuth()
  const save = useChangePassword()
  const [f, setF] = useState({ current: '', next: '', again: '' })
  const [mismatch, setMismatch] = useState(false)

  const submit = (e) => {
    e.preventDefault()
    if (f.next !== f.again) { setMismatch(true); return }
    save.mutate({ currentPassword: f.current, newPassword: f.next }, {
      onSuccess: () => updateUser({ mustChangePassword: false }),
    })
  }
  const change = (key) => (e) => { save.reset(); setMismatch(false); setF({ ...f, [key]: e.target.value }) }

  return (
    <AuthCard
      title="Choose your password"
      subtitle={`Welcome, ${user?.name}. You signed in with a temporary password; choose your own to continue.`}
      error={mismatch ? 'The two new passwords are not the same.' : save.error?.message}
      loading={save.isPending} submitLabel="Save and continue" onSubmit={submit}
      footer={<button type="button" className={linkBtn} onClick={() => logout()}>Sign out</button>}
    >
      <PasswordInput value={f.current} onChange={change('current')} placeholder="Temporary password from the email"
        autoComplete="current-password" />
      <PasswordInput value={f.next} onChange={change('next')} placeholder="New password (12+ characters)"
        autoComplete="new-password" minLength={12} />
      <PasswordInput value={f.again} onChange={change('again')} placeholder="New password again"
        autoComplete="new-password" minLength={12} />
      <p className="text-xs text-slate-500">Not a common password, and not containing your email&apos;s name.</p>
    </AuthCard>
  )
}
