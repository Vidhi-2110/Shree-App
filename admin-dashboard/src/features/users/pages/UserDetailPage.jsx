import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useUser } from '@/features/users/hooks/useUser'
import UserHeader from '@/features/users/components/UserHeader'
import UserActions from '@/features/users/components/UserActions'
import AccountCards from '@/features/users/components/AccountCards'
import PaymentsCard from '@/features/users/components/PaymentsCard'
import PassActionsCard from '@/features/users/components/PassActionsCard'
import PhonesCard from '@/features/users/components/PhonesCard'
import AiUseCard from '@/features/users/components/AiUseCard'
import UserActionDialog from '@/features/users/components/UserActionDialog'

// Everything an admin may know about one user: no messages, no memories. Actions need a reason and are logged.
export default function UserDetailPage() {
  const { id } = useParams()
  const query = useUser(id)
  const [dialog, setDialog] = useState(null) // { action, title, payload?, danger?, note?, defaults? }
  const open = (d, defaults) => setDialog({ ...d, defaults })

  // A user that doesn't exist (or a link that isn't a user ID) is a normal "not found", not an error.
  if (query.isError && [404, 422].includes(query.error?.status)) {
    return (
      <Card>
        <EmptyState title="User not found" message="Check the ID, or go back to the list." />
        <div className="mt-3 text-center"><Link to="/users" className="text-sm text-indigo-600 underline">← All users</Link></div>
      </Card>
    )
  }
  if (query.isError) return <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />

  return (
    <QueryBoundary query={query}>
      {(user) => (
        <div className="space-y-6">
          <UserHeader user={user} />
          <UserActions user={user} onAction={open} />
          <AccountCards user={user} />
          <PaymentsCard user={user} onAction={open} />
          <PassActionsCard user={user} onAction={open} />
          <PhonesCard user={user} />
          <AiUseCard user={user} />
          <UserActionDialog user={user} dialog={dialog} onClose={() => setDialog(null)} />
        </div>
      )}
    </QueryBoundary>
  )
}
