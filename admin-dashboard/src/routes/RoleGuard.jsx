import { Link } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { canAccess } from '@/lib/permissions'

// Renders children only if the user may open this navigation item; otherwise a "no access" message.
export default function RoleGuard({ item, children }) {
  const { user } = useAuth()
  if (canAccess(user, item)) return children

  return (
    <div className="flex flex-col items-center gap-2 p-16 text-center">
      <ShieldAlert size={36} className="text-slate-300 dark:text-night-empty" />
      <p className="font-medium text-slate-700">You don&apos;t have access to this page</p>
      <Link to="/" className="text-sm text-indigo-600 hover:underline">Back to dashboard</Link>
    </div>
  )
}
