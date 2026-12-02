import { Link } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { canAccess } from '../utils/roles.js'

// Renders children only if the user may open this menu item; otherwise a "no access" message.
export default function RequireRole({ item, children }) {
  const { user } = useAuth()
  if (canAccess(user, item)) return children

  return (
    <div className="flex flex-col items-center gap-2 p-16 text-center">
      <ShieldAlert size={36} className="text-slate-300" />
      <p className="font-medium text-slate-700">You don&apos;t have access to this page</p>
      <Link to="/" className="text-sm text-indigo-600 hover:underline">Back to dashboard</Link>
    </div>
  )
}
