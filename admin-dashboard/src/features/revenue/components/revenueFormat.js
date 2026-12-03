import { inr as rupees } from '@/lib/format'

export const usd = (n) => `$${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
// null means "cannot be worked out" (for example no dollar rate), shown as a dash
export const inr = (v) => (v == null ? '—' : rupees(v))
export const cell = (v, cur) => (v == null ? '—' : cur === 'usd' ? usd(v) : inr(v))
// An amount in its currency: rupees for India and for all markets together, dollars for overseas on its own.
export const amount = (v, currency = 'INR') => (v == null ? '—' : currency === 'USD' ? usd(v) : inr(v))
export const symbol = (currency = 'INR') => (currency === 'USD' ? '$' : '₹')
