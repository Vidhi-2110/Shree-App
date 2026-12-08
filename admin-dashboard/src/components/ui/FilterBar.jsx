import Button from '@/components/ui/Button'
import { MARKETS, RANGES } from '@/config/filters'

// A tab inside a .chip-group capsule: the chosen one is a navy pill with white text.
export function Chip({ active, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`rounded-full px-4 py-1.5 text-sm transition-colors ${active
        ? 'bg-brand-navy font-semibold text-on-navy shadow-sm'
        : 'text-slate-500 hover:text-brand-navy'} ${className}`}
      {...props}
    />
  )
}

// `filters` is useFilters() (context/FiltersContext): the choice is shared by every screen. `through`: the last day
// the date boxes offer (Downloads: the newest day with data).
export default function FilterBar({ filters, busy, through }) {
  const { market, setMarket, range, setRange, custom, setCustom, applied, setApplied } = filters
  const canShow = custom.from && custom.to && custom.from <= custom.to

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="chip-group">
        {MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}
      </div>
      <div className="chip-group">
        {RANGES.map(([v, l]) => (
          <Chip key={v} active={!applied && range === v} onClick={() => { setRange(v); setApplied(null) }}>{l}</Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        or
        <input type="date" aria-label="From" max={through} value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })}
          className="rounded-xl border-0 bg-card px-3 py-2 text-sm text-slate-600 shadow-sm dark:ring-1 dark:ring-inset dark:ring-control" />
        to
        <input type="date" aria-label="To" max={through} value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })}
          className="rounded-xl border-0 bg-card px-3 py-2 text-sm text-slate-600 shadow-sm dark:ring-1 dark:ring-inset dark:ring-control" />
        <Button disabled={!canShow} onClick={() => setApplied(custom)}>Show</Button>
      </div>
      {busy && <span className="text-xs text-slate-400">Updating…</span>}
    </div>
  )
}
