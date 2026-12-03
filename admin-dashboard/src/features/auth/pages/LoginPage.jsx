import { Navigate, useLocation } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import { useLoginFlow } from '@/features/auth/hooks/useLoginFlow'
import LoginShell from '@/features/auth/components/LoginShell'
import SignInStep from '@/features/auth/components/SignInStep'
import CodeStep from '@/features/auth/components/CodeStep'
import SetupStep from '@/features/auth/components/SetupStep'

// Public. Sign in with email and password, then the emailed code; or set up an account from an invite or reset link.
export default function LoginPage() {
  const { isAuthenticated } = useAuth()
  const from = useLocation().state?.from || '/'
  const flow = useLoginFlow(from)

  if (isAuthenticated) return <Navigate to={from} replace />

  return (
    <LoginShell>
      {flow.mode === 'signin' && <SignInStep flow={flow} />}
      {flow.mode === 'code' && <CodeStep flow={flow} />}
      {flow.mode === 'setup' && <SetupStep flow={flow} />}
    </LoginShell>
  )
}
