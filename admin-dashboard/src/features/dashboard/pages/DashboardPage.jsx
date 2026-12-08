import FilterBar from '@/components/ui/FilterBar'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useFilters } from '@/context/FiltersContext'
import { useDashboard } from '@/features/dashboard/hooks/useDashboard'
import OverviewCard from '@/features/dashboard/components/OverviewCard'
import GenderCard from '@/features/dashboard/components/GenderCard'
import StatCards from '@/features/dashboard/components/StatCards'
import TrendCharts from '@/features/dashboard/components/TrendCharts'
import UsersByLastMessage from '@/features/dashboard/components/UsersByLastMessage'
import SplitsCard from '@/features/dashboard/components/SplitsCard'
import RetentionCard from '@/features/dashboard/components/RetentionCard'

// Health of the product at a glance; market and dates from the top (All · 30 days to start, then your last choice).
export default function DashboardPage() {
  const filters = useFilters()
  const query = useDashboard(filters.params)

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} busy={query.isFetching && !query.isLoading} />
      <QueryBoundary query={query}>
        {(data) => (
          <>
            <div className="grid gap-6 xl:grid-cols-3">
              <OverviewCard data={data} />
              <GenderCard data={data} />
            </div>
            <StatCards data={data} />
            <TrendCharts data={data} />
            <div className="grid items-start gap-6 xl:grid-cols-3">
              <UsersByLastMessage items={data.lastMessage} market={filters.market} />
              <SplitsCard splits={data.splits} />
            </div>
            <RetentionCard rows={data.retention} />
          </>
        )}
      </QueryBoundary>
    </div>
  )
}
