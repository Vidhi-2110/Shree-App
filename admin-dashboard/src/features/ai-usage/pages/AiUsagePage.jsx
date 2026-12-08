import FilterBar from '@/components/ui/FilterBar'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { MiniBars } from '@/components/charts/mini'
import { metric } from '@/lib/chart'
import { useFilters } from '@/context/FiltersContext'
import { useAiUsage } from '@/features/ai-usage/hooks/useAiUsage'
import UsageTiles from '@/features/ai-usage/components/UsageTiles'
import SinceLaunchCard from '@/features/ai-usage/components/SinceLaunchCard'
import TokensPerDayCard from '@/features/ai-usage/components/TokensPerDayCard'
import QualitySignalsCard from '@/features/ai-usage/components/QualitySignalsCard'
import CostByPurposeCard from '@/features/ai-usage/components/CostByPurposeCard'
import HeaviestUsersCard from '@/features/ai-usage/components/HeaviestUsersCard'
// import PeakHoursCard from '@/features/ai-usage/components/PeakHoursCard' // hidden for now, see below
// import ModelUsageCard from '@/features/ai-usage/components/ModelUsageCard' // hidden for now, see below

// Where the money goes: chat replies, memory work and games, all in US dollars as billed.
export default function AiUsagePage() {
  const filters = useFilters()
  const query = useAiUsage(filters.params)

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} busy={query.isFetching && !query.isLoading} />
      <QueryBoundary query={query}>
        {(data) => (
          <>
            <UsageTiles kpis={data.kpis} />
            <SinceLaunchCard items={data.allTime} />
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2"><TokensPerDayCard rows={data.tokensPerDay} /></div>
              <QualitySignalsCard quality={data.quality} />
            </div>
            <MiniBars title="Cost per day ($)" data={data.costPerDay} color={metric('ai-cost', '#c4b8e6')} format={(v) => `$${v}`} height="h-56" />
            <CostByPurposeCard rows={data.costByPurpose} />
            {/* Hidden for now: "Peak chat hours" and "Usage by AI model". Uncomment this block and the two imports at the top to bring them back.
            <div className="grid gap-4 lg:grid-cols-2">
              <PeakHoursCard rows={data.peakHours} />
              <ModelUsageCard rows={data.byModel} />
            </div>
            */}
            <HeaviestUsersCard rows={data.heaviestUsers} />
          </>
        )}
      </QueryBoundary>
    </div>
  )
}
