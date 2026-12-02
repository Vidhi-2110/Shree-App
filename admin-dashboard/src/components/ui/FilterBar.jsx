import { useState } from 'react'
import Button from './Button.jsx'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['month', 'This month']]

// A tab inside a .chip-group capsule: the chosen one is a navy pill with white text.
export function Chip({ active, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`rounded-full px-4 py-1.5 text-sm transition-colors ${active
        ? 'bg-brand-navy font-semibold text-white shadow-sm'
        : 'text-slate-500 hover:text-brand-navy'} ${className}`}
      {...props}
    />
  )
}

// State for the market + date-range filters. `params` goes straight to the API call.
export function useFilters() {
  const [market, setMarket] = useState('all')
  const [range, setRange] = useState('30d')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [applied, setApplied] = useState(null) // { from, to } once "Show" is pressed
  const params = { market, ...(applied ?? { range }) }
  return { market, setMarket, range, setRange, custom, setCustom, applied, setApplied, params }
}

export default function FilterBar({ filters, busy }) {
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
        <input type="date" aria-label="From" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })}
          className="rounded-xl border-0 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm" />
        to
        <input type="date" aria-label="To" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })}
          className="rounded-xl border-0 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm" />
        <Button disabled={!canShow} onClick={() => setApplied(custom)}>Show</Button>
      </div>
      {busy && <span className="text-xs text-slate-400">Updating…</span>}
    </div>
  )
}
