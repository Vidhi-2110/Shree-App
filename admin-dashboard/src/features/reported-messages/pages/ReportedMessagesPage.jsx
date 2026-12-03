import { useState } from 'react'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { canAssign, canChange } from '@/lib/permissions'
import { useReports } from '@/features/reported-messages/hooks/useReports'
import ReportsFilters from '@/features/reported-messages/components/ReportsFilters'
import ReportsNotice from '@/features/reported-messages/components/ReportsNotice'
import ReportsTable from '@/features/reported-messages/components/ReportsTable'
import TicketPanel from '@/features/reported-messages/components/TicketPanel'

// User reports as tickets. Who reported it is never shown.
export default function ReportedMessagesPage() {
  const { user } = useAuth()
  const [market, setMarket] = useState('all')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState(null) // the ticket shown beside the list
  const query = useReports({ market, status: status || undefined })

  return (
    <div className="space-y-4">
      <ReportsFilters market={market} onMarket={setMarket} status={status} onStatus={setStatus} />
      <ReportsNotice />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <QueryBoundary query={query}>{(rows) => <ReportsTable rows={rows} onSelect={setSelected} />}</QueryBoundary>
        {selected && (
          <TicketPanel key={selected} id={selected} canChange={canChange(user, 'reports')} canAssign={canAssign(user)} onClose={() => setSelected(null)} />
        )}
      </div>
    </div>
  )
}
