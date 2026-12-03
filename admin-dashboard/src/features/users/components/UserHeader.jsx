import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'

// The masked email, the status, and a way back to the list.
export default function UserHeader({ user }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">{user.email}</h2>
      <div className="flex items-center gap-3">
        <Badge status={user.status} />
        <Link to="/users" className="text-sm text-indigo-600 underline">← All users</Link>
      </div>
    </div>
  )
}
