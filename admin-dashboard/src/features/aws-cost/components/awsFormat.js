export const usd = (v) => `$${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// The pastel colour of each service in the chart, and a deeper shade of each (same order) for readable text on white.
export const SERVICE_COLORS = ['#a597d3', '#e8a3bf', '#f2d894', '#9fd4bd', '#a9c7e8', '#f0b997', '#c9c0d8', '#b7b2c4']
export const DEEP_COLORS = ['#7f69c4', '#d4688f', '#b8921f', '#3f9f7c', '#4f89c9', '#d4804c', '#8a7fae', '#8a8699']
export const ENVS = [['production', 'Production'], ['staging', 'Staging']]
