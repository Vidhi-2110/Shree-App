import AuthCard from '@/features/auth/components/AuthCard'
import PasswordInput, { authField } from '@/features/auth/components/PasswordInput'
import { USE_MOCK } from '@/lib/api'
import { MOCK_PASSWORD } from '@/lib/mock/db'

// Step 1: email and password.
export default function SignInStep({ flow }) {
  const { email, setEmail, password, setPassword, notice, error, loading, submitPassword } = flow
  return (
    <AuthCard
      title="Sign in to your account" subtitle="Only invited people can sign in."
      notice={notice} error={error} loading={loading} submitLabel="Next" onSubmit={submitPassword}
      footer={<p className="text-xs text-slate-400">Forgot your password? Ask an owner to reset your access from the Team page: a new temporary password is emailed to you.</p>}
    >
      <input type="email" required placeholder="Email" autoComplete="email" value={email}
        onChange={(e) => setEmail(e.target.value)} className={authField} />
      <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
      {USE_MOCK && <p className="text-xs text-slate-400">Mock mode: the sample team signs in with the password {MOCK_PASSWORD}</p>}
    </AuthCard>
  )
}
