import { num } from '@/lib/format'

export const price = (p) => (p.currency === 'USD' ? `$${p.price.toFixed(2)}` : `₹${num(p.price)}`)
export const lasts = (h) => (!h ? '—' : h < 24 || h % 24 ? `${h} h` : `${h / 24} day${h === 24 ? '' : 's'}`)
export const shortDateTime = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
