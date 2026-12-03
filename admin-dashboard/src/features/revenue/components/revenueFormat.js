import { inr as rupees } from '@/lib/format'

export const usd = (n) => `$${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
// null means "cannot be worked out" (for example no dollar rate), shown as a dash
export const inr = (v) => (v == null ? '—' : rupees(v))
export const dash = (v, f) => (v ? f(v) : '—')
export const cell = (v, cur) => (v == null ? '—' : cur === 'usd' ? usd(v) : inr(v))
