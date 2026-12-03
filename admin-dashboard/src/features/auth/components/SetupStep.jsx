import AuthCard from '@/features/auth/components/AuthCard'
import PasswordInput, { authField } from '@/features/auth/components/PasswordInput'

const linkBtn = 'text-sm text-indigo-600 hover:underline'

// The emailed invite or reset link opens this: the token is filled in; name and a new password (12+ characters).
export default function SetupStep({ flow }) {
  const { setup, setSetup, error, loading, submitSetup, backToSignIn } = flow
  return (
    <AuthCard
      title="Set up your account" subtitle="Paste your invite or reset link token, then choose a name and a new password."
      error={error} loading={loading} submitLabel="Continue" onSubmit={submitSetup}
      footer={<button type="button" className={linkBtn} onClick={backToSignIn}>Back to sign in</button>}
    >
      <input required placeholder="Invite or reset token" aria-label="Invite or reset token" value={setup.token}
        onChange={(e) => setSetup({ ...setup, token: e.target.value })} className={authField} />
      <input required placeholder="Your name" aria-label="Your name" autoComplete="name" value={setup.name}
        onChange={(e) => setSetup({ ...setup, name: e.target.value })} className={authField} />
      <PasswordInput value={setup.password} onChange={(e) => setSetup({ ...setup, password: e.target.value })}
        placeholder="New password (12+ characters)" autoComplete="new-password" minLength={12} />
    </AuthCard>
  )
}
