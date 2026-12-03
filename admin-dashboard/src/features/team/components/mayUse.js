import { SCREENS } from '@/config/permissions'

// "dashboard, ai usage, reports ✎" (✎ = may change). Owners may use everything.
export function mayUse(m) {
  if (m.role === 'owner') return 'everything'
  const parts = SCREENS.filter((s) => m.permissions[s.key] !== 'none')
    .map((s) => `${s.label.toLowerCase()}${m.permissions[s.key] === 'change' ? ' ✎' : ''}`)
  return parts.length ? parts.join(', ') : 'nothing'
}
