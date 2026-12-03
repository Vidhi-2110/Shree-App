import { useState } from 'react'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { canChange } from '@/lib/permissions'
import { usePlans } from '@/features/plans/hooks/usePlans'
import { usePasses } from '@/features/plans/hooks/usePasses'
import PlansHeader from '@/features/plans/components/PlansHeader'
import PlansTable from '@/features/plans/components/PlansTable'
import PassFilters from '@/features/plans/components/PassFilters'
import PassesTable from '@/features/plans/components/PassesTable'
import BuyerPanel from '@/features/plans/components/BuyerPanel'

// Change plans without an app update, and look after buyers. Two tabs: Plans and Passes.
export default function PlansPage() {
  const { user } = useAuth()
  const canChangePlans = canChange(user, 'plans')
  const [tab, setTab] = useState('plans')
  const [market, setMarket] = useState('all')
  const [creating, setCreating] = useState(false)
  const [passFilters, setPassFilters] = useState({ plan: '', status: '', kind: '' })
  const [buyer, setBuyer] = useState(null) // the user ID of the buyer shown beside the list

  const plans = usePlans(market)
  const passes = usePasses({ market, plan: passFilters.plan || undefined, status: passFilters.status || undefined, kind: passFilters.kind || undefined })

  return (
    <div className="space-y-4">
      <PlansHeader tab={tab} onTab={setTab} market={market} onMarket={setMarket} canChange={canChangePlans} onNewPlan={() => setCreating(true)} />

      {tab === 'plans' ? (
        <QueryBoundary query={plans}>
          {(rows) => <PlansTable rows={rows} canChange={canChangePlans} creating={creating} onCloseCreate={() => setCreating(false)} />}
        </QueryBoundary>
      ) : (
        <div className="space-y-4">
          <PassFilters filters={passFilters} onChange={setPassFilters} />
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <QueryBoundary query={passes}>{(rows) => <PassesTable rows={rows} onSelect={setBuyer} />}</QueryBoundary>
            {buyer && <BuyerPanel key={buyer} userId={buyer} canChange={canChangePlans} onClose={() => setBuyer(null)} />}
          </div>
          <p className="text-xs text-slate-500">
            Live · Queued (starts when the live pass ends) · Ended · Ended early (by an admin) · Refunded. Given = a complimentary pass from an admin.
          </p>
        </div>
      )}
    </div>
  )
}
