import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import Loader from '@/components/ui/Loader'

// Waits for the server to say who is signed in, then: not signed in (or still on the temporary password) goes to
// /login, remembering where you wanted to go.
export default function ProtectedRoute() {
  const { isAuthenticated, loading, user } = useAuth()
  const location = useLocation()
  if (loading) return <Loader label="Checking your session..." />
  return isAuthenticated && !user.mustChangePassword
    ? <Outlet />
    : <Navigate to="/login" replace state={{ from: location.pathname }} />
}
