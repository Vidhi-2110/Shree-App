import { useState } from 'react'

// State for the market + date-range filters (used with components/ui/FilterBar). `params` goes straight to the API call.
export function useFilters() {
  const [market, setMarket] = useState('all')
  const [range, setRange] = useState('30d')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [applied, setApplied] = useState(null) // { from, to } once "Show" is pressed
  const params = { market, ...(applied ?? { range }) }
  return { market, setMarket, range, setRange, custom, setCustom, applied, setApplied, params }
}
