import { useState } from 'react'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { canChange } from '@/lib/permissions'
import { useRevenue } from '@/features/revenue/hooks/useRevenue'
import RevenueFilters from '@/features/revenue/components/RevenueFilters'
import RevenueAlerts from '@/features/revenue/components/RevenueAlerts'
import RevenueTiles from '@/features/revenue/components/RevenueTiles'
import SalesToProfitCard from '@/features/revenue/components/SalesToProfitCard'
import MonthlyTrendCard from '@/features/revenue/components/MonthlyTrendCard'
import ByStoreCard from '@/features/revenue/components/ByStoreCard'
import ByPlanCard from '@/features/revenue/components/ByPlanCard'
import OtherCostsCard from '@/features/revenue/components/OtherCostsCard'
import DollarRatesCard from '@/features/revenue/components/DollarRatesCard'

// Where the money comes from and what is left. Month picker; costs and the dollar rate need Revenue: change.
export default function RevenuePage() {
  const { user } = useAuth()
  const canEdit = canChange(user, 'revenue')
  const [market, setMarket] = useState('all')
  const [month, setMonth] = useState('') // '' = the latest month
  const query = useRevenue({ market, ...(month && { month }) })

  return (
    <div className="space-y-6">
      <RevenueFilters market={market} onMarket={setMarket} month={query.data?.month} months={query.data?.months ?? []} onMonth={setMonth}
        busy={query.isFetching && !query.isLoading} />
      <QueryBoundary query={query}>
        {(data) => (
          <>
            <RevenueAlerts alerts={data.alerts} />
            <RevenueTiles kpis={data.kpis} />
            <SalesToProfitCard rows={data.sales} note={data.salesNote} month={data.month} />
            <MonthlyTrendCard rows={data.monthRows} />
            <ByStoreCard rows={data.byStore} note={data.storeNote} month={data.month} />
            <ByPlanCard rows={data.byPlan} month={data.month} />
            <OtherCostsCard rows={data.otherCosts} month={data.month} canEdit={canEdit} />
            <DollarRatesCard rows={data.rates} month={data.month} canEdit={canEdit} />
          </>
        )}
      </QueryBoundary>
    </div>
  )
}
