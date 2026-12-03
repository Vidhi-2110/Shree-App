import Loader from '@/components/ui/Loader'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'

// Every page's loading, error and empty states in one place.
//   <QueryBoundary query={useThing()} isEmpty={(data) => !data.length} emptyTitle="No things">{(data) => <Table rows={data} />}</QueryBoundary>
// Old data stays on screen while a filter reloads (the query should use placeholderData); only a first load shows the spinner.
export default function QueryBoundary({ query, isEmpty, emptyTitle, emptyMessage, children }) {
  if (query.isLoading) return <Loader />
  if (query.isError && query.data === undefined) {
    return <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
  }
  if (query.data !== undefined && isEmpty?.(query.data)) return <EmptyState title={emptyTitle} message={emptyMessage} />
  return children(query.data)
}
