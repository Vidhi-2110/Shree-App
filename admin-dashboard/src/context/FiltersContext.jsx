import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { MARKETS, RANGES } from '@/config/filters'

// The market switch and the dates (components/ui/FilterBar): one choice for the whole signed-in session. It stays as you
// move between screens and through a page reload, and starts again at All · 30 days after signing out and in.
const KEY = 'shree-filters'
const START = { market: 'all', range: '30d', custom: { from: '', to: '' }, applied: null }
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isDays = (v) => v && isDay(v.from) && isDay(v.to) && v.from <= v.to

// What this tab saved, if it is still a valid choice; otherwise the start.
function saved() {
  try {
    const found = JSON.parse(sessionStorage.getItem(KEY)) ?? {}
    return {
      market: MARKETS.some(([v]) => v === found.market) ? found.market : START.market,
      range: RANGES.some(([v]) => v === found.range) ? found.range : START.range,
      custom: { from: isDay(found.custom?.from) ? found.custom.from : '', to: isDay(found.custom?.to) ? found.custom.to : '' },
      applied: isDays(found.applied) ? { from: found.applied.from, to: found.applied.to } : null,
    }
  } catch {
    return START
  }
}

const FiltersContext = createContext(null)

// Mounted by the signed-in layout, so it closes on sign-out; closing it forgets the choice for the next person.
export function FiltersProvider({ children }) {
  const [state, setState] = useState(saved)
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode: memory only */ } }, [state])
  useEffect(() => () => { try { sessionStorage.removeItem(KEY) } catch { /* ignore */ } }, [])

  // Stable setters (safe in effects); setting the same value changes nothing.
  const setters = useMemo(() => {
    const put = (key) => (value) => setState((s) => (s[key] === value ? s : { ...s, [key]: value }))
    return { setMarket: put('market'), setRange: put('range'), setCustom: put('custom'), setApplied: put('applied') }
  }, [])
  const { market, range, applied } = state
  // `params` goes straight to the API call: the market, and the quick range or the dates applied with Show.
  const value = useMemo(
    () => ({ ...state, ...setters, params: { market, ...(applied ?? { range }) } }),
    [state, setters, market, range, applied],
  )
  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFilters = () => useContext(FiltersContext)
