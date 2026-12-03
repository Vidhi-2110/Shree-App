import { Chip } from '@/components/ui/FilterBar'
import { REPORT_REASONS, REPORT_STATUSES } from '@/config/constants'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const STATUS_FILTERS = [
  { value: '', label: 'All statuses' }, { value: 'open', label: 'Open (assigned or in progress)' }, { value: 'resolved', label: 'Resolved (closed)' },
  ...REPORT_STATUSES,
]
const REASON_FILTERS = [{ value: '', label: 'All reasons' }, ...REPORT_REASONS]
const selectClass = 'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm'

// The market tabs, a status filter (all, open, resolved, or one status) and a reason filter.
export default function ReportsFilters({ market, onMarket, status, onStatus, reason, onReason }) {
  return (
    <div className="flex flex-wrap items-center justify-start gap-3">
      <div className="chip-group">{MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => onMarket(v)}>{l}</Chip>)}</div>
      <select aria-label="Status" value={status} onChange={(e) => onStatus(e.target.value)} className={selectClass}>
        {STATUS_FILTERS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <select aria-label="Reason" value={reason} onChange={(e) => onReason(e.target.value)} className={selectClass}>
        {REASON_FILTERS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}
