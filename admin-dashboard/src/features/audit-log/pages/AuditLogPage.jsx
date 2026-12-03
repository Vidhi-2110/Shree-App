import { useState } from 'react'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { auditLabel } from '@/config/audit'
import { useAuditLog, useAuditPeople } from '@/features/audit-log/hooks/useAuditLog'
import AuditFilters from '@/features/audit-log/components/AuditFilters'
import AuditTable from '@/features/audit-log/components/AuditTable'

const noFilters = { who: '', action: '', from: '', to: '' }

// Every sign-in, change and download, newest first. Read only.
export default function AuditLogPage() {
  const [filters, setFilters] = useState(noFilters)
  const query = useAuditLog(filters)
  const { data: people = [] } = useAuditPeople()

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Every sign-in, change and download, newest first. Nobody can edit or delete it.</p>
      <AuditFilters filters={filters} people={people} onChange={setFilters} onClear={() => setFilters(noFilters)} />
      <QueryBoundary query={query} isEmpty={(d) => !d.length} emptyTitle="No activity found" emptyMessage="Try different filters.">
        {(data) => <AuditTable rows={data.map((e) => ({ ...e, actionLabel: auditLabel(e.action) }))} />}
      </QueryBoundary>
    </div>
  )
}
