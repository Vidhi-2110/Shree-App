// Shared helpers for turning the server's answers into what the screens show. The server sends raw values: money in
// minor units (paise or cents) or as US-dollar decimal strings, shares as 0–1, dates as India days (IST).
import { inr, num } from '@/lib/format'

// Today in India (the server's reports count India days), as YYYY-MM-DD.
const istToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
const shiftDay = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10)
export const istMonth = () => istToday().slice(0, 7)

// A quick range ending on `last` (YYYY-MM-DD) as [from, to]: Today, 7 or 30 days counted back, or This month from the 1st.
export function rangeDays(range, last) {
  if (range === 'month') return [`${last.slice(0, 8)}01`, last]
  const back = { today: 0, '7d': 6, '30d': 29 }[range] ?? 29
  return [shiftDay(last, -back), last]
}

// The filter bar's choice as the server's from / to (India days): a quick range ends today.
export function rangeParams({ range, from, to }) {
  if (from || to) return { from, to }
  const [start, end] = rangeDays(range ?? '30d', istToday())
  return { from: start, to: end }
}

// The market switch: 'all' | 'india' | 'overseas'; the server takes the same words.
export const marketParam = (market) => market || 'all'

// US dollars from the server's decimal strings ("0.00320000"); null shows as a dash.
export const usd = (value, digits = 2) => (value == null ? '—' : `$${Number(value).toFixed(digits)}`)
// Money in minor units with its currency: paise for INR, cents for USD.
export const money = (minor, currency = 'INR') => {
  if (minor == null) return '—'
  const major = minor / 100
  return currency === 'USD' ? `$${major.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : inr(major)
}
// A share (0–1) as a percentage number with one decimal, for the screens' "41.2%".
export const percent = (share) => (share == null ? null : Math.round(share * 1000) / 10)
export const count = (n) => (n == null ? '—' : num(n))

// A server code in words: "never_started" -> "Never started".
export const words = (code) => (code ? code.charAt(0).toUpperCase() + code.slice(1).replace(/_/g, ' ') : '')
