import { Navigate, useLocation } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import { useLoginFlow } from '@/features/auth/hooks/useLoginFlow'
import Loader from '@/components/ui/Loader'
import LoginShell from '@/features/auth/components/LoginShell'
import SignInStep from '@/features/auth/components/SignInStep'
import CodeStep from '@/features/auth/components/CodeStep'
import ChoosePasswordStep from '@/features/auth/components/ChoosePasswordStep'

// Public. Sign in with email and password, then the emailed code. Signed in with a temporary password (an invite or a
// reset), the only next step is choosing your own.
export default function LoginPage() {
  const { isAuthenticated, loading, user } = useAuth()
  const from = useLocation().state?.from || '/'
  const flow = useLoginFlow(from)

  if (loading) return <Loader label="Checking your session..." />
  if (isAuthenticated && !user.mustChangePassword) return <Navigate to={from} replace />

  return (
    <LoginShell>
      {isAuthenticated && <ChoosePasswordStep />}
      {!isAuthenticated && flow.mode === 'signin' && <SignInStep flow={flow} />}
      {!isAuthenticated && flow.mode === 'code' && <CodeStep flow={flow} />}
    </LoginShell>
  )
}
