import { useState } from 'react'
import FilterBar from '@/components/ui/FilterBar'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { MARKETS } from '@/config/filters'
import { useFilters } from '@/context/FiltersContext'
import { rangeDays } from '@/lib/adapt'
import { useDownload, useDownloadInfo } from '@/features/downloads/hooks/useDownloads'
import DownloadNotice from '@/features/downloads/components/DownloadNotice'
import ReportsList from '@/features/downloads/components/ReportsList'

// CSV reports for a market and dates, the same choice as on the Dashboard and AI usage. A quick range ends on the newest
// day with data. The server lists only the reports you may download.
export default function DownloadsPage() {
  const filters = useFilters()
  const { market, range, applied } = filters
  const [message, setMessage] = useState(null) // { id, ok, text }
  const query = useDownloadInfo()
  const get = useDownload({
    onSuccess: (_, { id }) => setMessage({ id, ok: true, text: 'Downloaded.' }),
    onError: (e, { id }) => setMessage({ id, ok: false, text: e.message }),
  })

  return (
    <QueryBoundary query={query}>
      {(info) => {
        const [from, to] = applied ? [applied.from, applied.to] : rangeDays(range, info.through)
        const left = Math.max(0, info.limit - info.used)
        return (
          <div className="space-y-4">
            <FilterBar filters={filters} through={info.through} />
            <DownloadNotice limit={info.limit} left={left} />
            <p className="text-xs text-slate-500">For {from} to {to} · {MARKETS.find(([v]) => v === market)[1]} · data runs to {info.through}</p>
            <ReportsList reports={info.reports} message={message}
              pendingId={get.isPending ? get.variables.id : null} disabled={get.isPending || left === 0 || !from || !to}
              onDownload={(id) => { setMessage(null); get.mutate({ id, params: { market, from, to } }) }} />
          </div>
        )
      }}
    </QueryBoundary>
  )
}
