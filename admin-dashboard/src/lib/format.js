export const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
export const num = (n) => new Intl.NumberFormat('en-IN').format(n)
export const compact = (n) => new Intl.NumberFormat('en-IN', { notation: 'compact' }).format(n)
export const dateTime = (s) => new Date(s).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
export const dateOnly = (s) => new Date(s).toLocaleDateString('en-IN', { dateStyle: 'medium' })
