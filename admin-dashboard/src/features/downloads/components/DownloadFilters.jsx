import { useState } from 'react'
import Button from '@/components/ui/Button'
import { Chip } from '@/components/ui/FilterBar'
import { MARKETS, RANGES } from '@/features/downloads/components/downloadRange'

const dateClass = 'rounded-xl border-0 bg-card px-3 py-2 text-sm text-slate-600 shadow-sm dark:ring-1 dark:ring-inset dark:ring-control'

// Market, a quick range, or your own dates (Show applies them).
export default function DownloadFilters({ market, onMarket, range, onRange, through, onCustom }) {
  const [custom, setCustom] = useState({ from: '', to: '' }) // what is typed
  return (
    <div className="flex flex-wrap items-center justify-start gap-x-4 gap-y-2">
      <div className="chip-group">{MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => onMarket(v)}>{l}</Chip>)}</div>
      <div className="chip-group">{RANGES.map(([v, l]) => <Chip key={v} active={range === v} onClick={() => onRange(v)}>{l}</Chip>)}</div>
      <form className="flex items-center gap-2 text-sm text-slate-500"
        onSubmit={(e) => { e.preventDefault(); if (custom.from && custom.to) onCustom(custom) }}>
        or
        <input type="date" aria-label="From" max={through} value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={dateClass} />
        to
        <input type="date" aria-label="To" max={through} value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={dateClass} />
        <Button type="submit" variant="secondary" disabled={!custom.from || !custom.to || custom.from > custom.to}>Show</Button>
      </form>
    </div>
  )
}
