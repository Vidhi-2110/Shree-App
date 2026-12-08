import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { useFilters } from '@/context/FiltersContext'
import { canAssign, canChange } from '@/lib/permissions'
import { useReports } from '@/features/reported-messages/hooks/useReports'
import ReportsFilters from '@/features/reported-messages/components/ReportsFilters'
import ReportsNotice from '@/features/reported-messages/components/ReportsNotice'
import ReportsTable from '@/features/reported-messages/components/ReportsTable'
import TicketPanel from '@/features/reported-messages/components/TicketPanel'

// User reports as tickets. Who reported it is never shown. /reported-messages/:id (the link in the emails) opens that
// ticket beside the list; choosing a row changes the address the same way.
export default function ReportedMessagesPage() {
  const { user } = useAuth()
  const { id: selected } = useParams()
  const navigate = useNavigate()
  const { market, setMarket } = useFilters() // shared with every screen (context/FiltersContext)
  const [status, setStatus] = useState('')
  const [reason, setReason] = useState('')
  const query = useReports({ market, status, reason })

  return (
    <div className="space-y-4">
      <ReportsFilters market={market} onMarket={setMarket} status={status} onStatus={setStatus} reason={reason} onReason={setReason} />
      <ReportsNotice />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <QueryBoundary query={query}>{() => <ReportsTable query={query} onSelect={(id) => navigate(`/reported-messages/${id}`)} />}</QueryBoundary>
        {selected && (
          <TicketPanel key={selected} id={selected} canChange={canChange(user, 'reports')} canAssign={canAssign(user)}
            onClose={() => navigate('/reported-messages')} />
        )}
      </div>
    </div>
  )
}
