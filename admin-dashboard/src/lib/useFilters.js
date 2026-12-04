import { useState } from 'react'

// The market + date-range filters (used with components/ui/FilterBar). `params` goes straight to the API call.
// They are kept for the whole signed-in session: choose a range on the Dashboard and it is still chosen when you
// come back from another page (and after a reload). Signing out forgets them (resetFilters).
const KEY = 'shree-filters'
const blank = () => ({ market: 'all', range: '30d', custom: { from: '', to: '' }, applied: null })

const read = () => {
  try { return { ...blank(), ...JSON.parse(sessionStorage.getItem(KEY)) } } catch { return blank() }
}
let saved = read()

export const resetFilters = () => {
  saved = blank()
  try { sessionStorage.removeItem(KEY) } catch { /* ignore */ }
}

export function useFilters() {
  const [state, setState] = useState(saved)
  const update = (patch) => {
    saved = { ...saved, ...patch }
    try { sessionStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* ignore */ }
    setState(saved)
  }
  const { market, range, custom, applied } = state
  const params = { market, ...(applied ?? { range }) } // applied = { from, to } once "Show" is pressed
  return {
    market, setMarket: (v) => update({ market: v }),
    range, setRange: (v) => update({ range: v }),
    custom, setCustom: (v) => update({ custom: v }),
    applied, setApplied: (v) => update({ applied: v }),
    params,
  }
}
