import { Chip } from '@/components/ui/FilterBar'
import { REPORT_STATUSES } from '@/config/constants'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const STATUS_FILTERS = [
  { value: '', label: 'All statuses' }, { value: 'Open', label: 'Open (not closed)' }, { value: 'Resolved', label: 'Resolved (closed)' },
  ...REPORT_STATUSES.map((s) => ({ value: s, label: s })),
]

// The market tabs and a status filter (all, Open, Resolved, or one status).
export default function ReportsFilters({ market, onMarket, status, onStatus }) {
  return (
    <div className="flex flex-wrap items-center justify-start gap-3">
      <div className="chip-group">{MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => onMarket(v)}>{l}</Chip>)}</div>
      <select aria-label="Status" value={status} onChange={(e) => onStatus(e.target.value)} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm">
        {STATUS_FILTERS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}
