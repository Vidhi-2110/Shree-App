import { useState } from 'react'
import Button from './Button.jsx'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['month', 'This month']]

export function Chip({ active, ...props }) {
  return (
    <button
      type="button"
      className={`rounded-full border px-3 py-1 text-sm ${active
        ? 'border-indigo-600 bg-indigo-600 text-white'
        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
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
      <div className="flex gap-2">
        {MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}
      </div>
      <div className="flex gap-2">
        {RANGES.map(([v, l]) => (
          <Chip key={v} active={!applied && range === v} onClick={() => { setRange(v); setApplied(null) }}>{l}</Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        or
        <input type="date" aria-label="From" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })}
          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-slate-700" />
        to
        <input type="date" aria-label="To" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })}
          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-slate-700" />
        <Button variant="secondary" disabled={!canShow} onClick={() => setApplied(custom)}>Show</Button>
      </div>
      {busy && <span className="text-xs text-slate-400">Updating…</span>}
    </div>
  )
}
