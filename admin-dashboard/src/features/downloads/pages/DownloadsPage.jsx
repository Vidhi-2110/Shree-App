import { useState } from 'react'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { DOWNLOAD_REPORTS } from '@/config/constants'
import { canAccess } from '@/lib/permissions'
import { useDownload, useDownloadInfo } from '@/features/downloads/hooks/useDownloads'
import DownloadFilters from '@/features/downloads/components/DownloadFilters'
import DownloadNotice from '@/features/downloads/components/DownloadNotice'
import ReportsList from '@/features/downloads/components/ReportsList'
import { MARKETS, resolveRange } from '@/features/downloads/components/downloadRange'

// CSV reports for a market and dates. Only the reports you may use are listed.
export default function DownloadsPage() {
  const { user } = useAuth()
  const [market, setMarket] = useState('all')
  const [range, setRange] = useState('30d')
  const [applied, setApplied] = useState(null) // { from, to } once Show is pressed
  const [message, setMessage] = useState(null) // { id, ok, text }
  const query = useDownloadInfo()
  const get = useDownload({
    onSuccess: (res, { id }) => setMessage({ id, ok: true, text: `Downloaded ${res.rows} rows.` }),
    onError: (e, { id }) => setMessage({ id, ok: false, text: e.message }),
  })

  return (
    <QueryBoundary query={query}>
      {(info) => {
        const [from, to] = applied && range === 'custom' ? [applied.from, applied.to] : resolveRange(range, info.through)
        const left = Math.max(0, info.limit - info.used)
        return (
          <div className="space-y-4">
            <DownloadFilters market={market} onMarket={setMarket} range={range} onRange={setRange} through={info.through}
              onCustom={(c) => { setApplied(c); setRange('custom') }} />
            <DownloadNotice limit={info.limit} left={left} />
            <p className="text-xs text-slate-500">For {from} to {to} · {MARKETS.find(([v]) => v === market)[1]} · data runs to {info.through}</p>
            <ReportsList reports={DOWNLOAD_REPORTS.filter((r) => canAccess(user, r.access))} message={message}
              pendingId={get.isPending ? get.variables.id : null} disabled={get.isPending || left === 0 || !from || !to}
              onDownload={(id) => { setMessage(null); get.mutate({ id, params: { market, from, to } }) }} />
          </div>
        )
      }}
    </QueryBoundary>
  )
}
