import { tone } from '@/lib/chart'

export const usd = (v) => `$${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// The pastel colour of each service in the chart (its data colour in dark mode), and a deeper shade of each (same order)
// for readable text on white.
export const SERVICE_COLORS = [
  tone('lavender', '#a597d3'), tone('pink', '#e8a3bf'), tone('coral', '#f2d894'), tone('mint', '#9fd4bd'),
  tone('sky', '#a9c7e8'), tone('lime', '#f0b997'), tone('violet', '#c9c0d8'), tone('rest', '#b7b2c4'),
]
export const DEEP_COLORS = ['#7f69c4', '#d4688f', '#b8921f', '#3f9f7c', '#4f89c9', '#d4804c', '#8a7fae', '#8a8699']
export const ENVS = [['production', 'Production'], ['staging', 'Staging']]
