import QueryBoundary from '@/components/ui/QueryBoundary'
import { useUsers } from '@/features/users/hooks/useUsers'
import { useUserFilters } from '@/features/users/hooks/useUserFilters'
import UserFilters from '@/features/users/components/UserFilters'
import UsersTable from '@/features/users/components/UsersTable'

// Find a user for support or a request. Metadata only: emails are masked, and an exact ID or email finds one person.
export default function UsersPage() {
  const filters = useUserFilters()
  const query = useUsers(filters.params)

  return (
    <div className="space-y-4">
      <UserFilters filters={filters} />
      <QueryBoundary query={query}>
        {(rows) => <UsersTable rows={rows} updating={query.isFetching} />}
      </QueryBoundary>
    </div>
  )
}
