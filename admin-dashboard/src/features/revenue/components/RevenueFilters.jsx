import { Chip } from '@/components/ui/FilterBar'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]

// The market tabs and the month picker.
export default function RevenueFilters({ market, onMarket, month, months, onMonth, busy }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="chip-group">
        {MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => onMarket(v)}>{l}</Chip>)}
      </div>
      {month && (
        <label className="flex items-center gap-2 text-sm text-slate-500">
          Month
          <select value={month} onChange={(e) => onMonth(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-slate-700">
            {[...months].reverse().map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      )}
      {busy && <span className="text-xs text-slate-400">Updating…</span>}
    </div>
  )
}
