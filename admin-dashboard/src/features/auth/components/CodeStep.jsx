import AuthCard from '@/features/auth/components/AuthCard'
import { authField } from '@/features/auth/components/PasswordInput'

const linkBtn = 'text-sm text-indigo-600 hover:underline'

// Step 2: the 6-digit code from the email. On a test server without email the code is shown on the page.
export default function CodeStep({ flow }) {
  const { sent, code, setCode, notice, error, loading, submitCode, resend, backToSignIn } = flow
  return (
    <AuthCard
      title="Check your email" subtitle={`We emailed a 6-digit code to ${sent?.maskedEmail}. It works for 5 minutes and only once.`}
      notice={notice} error={error} loading={loading} submitLabel="Sign in" onSubmit={submitCode}
      footer={(
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" className={linkBtn} onClick={resend} disabled={loading}>Didn&apos;t get it? Send a new code</button>
          <button type="button" className={linkBtn} onClick={backToSignIn}>Back</button>
        </div>
      )}
    >
      {sent?.testCode && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Test server without email: your code is <strong>{sent.testCode}</strong>
        </p>
      )}
      <input
        inputMode="numeric" autoComplete="one-time-code" required maxLength={6} pattern="\d{6}" placeholder="6-digit code"
        aria-label="Code from the email" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        className={`${authField} text-center text-lg tracking-[0.5em]`}
      />
    </AuthCard>
  )
}
