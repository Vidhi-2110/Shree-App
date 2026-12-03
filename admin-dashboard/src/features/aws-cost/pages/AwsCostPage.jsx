import { useState } from 'react'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAwsCost } from '@/features/aws-cost/hooks/useAwsCost'
import AwsFilters from '@/features/aws-cost/components/AwsFilters'
import AwsNotices from '@/features/aws-cost/components/AwsNotices'
import AwsTiles from '@/features/aws-cost/components/AwsTiles'
import CostPerDayCard from '@/features/aws-cost/components/CostPerDayCard'
import CostByServiceCard from '@/features/aws-cost/components/CostByServiceCard'
import BudgetCard from '@/features/aws-cost/components/BudgetCard'

// What the servers cost, in US dollars: production or staging, per day and per service, against the budget.
export default function AwsCostPage() {
  const [env, setEnv] = useState('production')
  const [month, setMonth] = useState('')
  const query = useAwsCost({ env, ...(month && { month }) })

  return (
    <div className="space-y-6">
      <AwsFilters env={env} onEnv={setEnv} month={query.data?.month} months={query.data?.months ?? []} onMonth={setMonth}
        busy={query.isFetching && !query.isLoading} />
      <QueryBoundary query={query}>
        {(data) => (
          <>
            <AwsNotices data={data} env={env} />
            <AwsTiles kpis={data.kpis} />
            <CostPerDayCard data={data} env={env} />
            <CostByServiceCard data={data} />
            <BudgetCard budget={data.budget} env={env} />
          </>
        )}
      </QueryBoundary>
    </div>
  )
}
