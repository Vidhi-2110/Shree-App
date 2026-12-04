import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useFilters } from '@/context/FiltersContext'

export const GROUPS = [
  { value: 'active', label: 'Active' }, { value: 'cooling', label: 'Cooling' }, { value: 'inactive', label: 'Inactive' },
  { value: 'dormant', label: 'Dormant' }, { value: 'never_started', label: 'Never started' },
]
const empty = { q: '', group: '', status: '', gender: '', plan: '', from: '', to: '', sort: 'last_active_at', order: 'desc' }

// The Users filters. A market tab applies at once (the market shared with every screen); the form applies when Search
// is pressed. The Dashboard can open this page already filtered, for example /users?group=never_started&market=india.
export function useUserFilters() {
  const [sp] = useSearchParams()
  const start = { ...empty, group: GROUPS.some((g) => g.value === sp.get('group')) ? sp.get('group') : '' }
  const { market, setMarket } = useFilters()
  const linked = ['all', 'india', 'overseas'].includes(sp.get('market')) ? sp.get('market') : null
  useEffect(() => { if (linked) setMarket(linked) }, [linked, setMarket])
  const [draft, setDraft] = useState(start)
  const [applied, setApplied] = useState(start)

  return {
    market, setMarket, draft, setDraft,
    apply: () => setApplied(draft),
    clear: () => { setDraft(empty); setApplied(empty) },
    params: { ...applied, market },
  }
}
