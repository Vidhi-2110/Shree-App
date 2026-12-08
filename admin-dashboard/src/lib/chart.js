// Small helpers for the charts.
export const dayLabel = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Chart colours from the theme (index.css); each switches with light and dark mode.
export const GRID = 'var(--color-grid)'
export const AXIS = 'var(--color-axis)'
export const LEGEND = 'var(--color-legend)'

// A metric's colour. Dark mode gives each metric one colour everywhere (index.css, .dark --metric-*); light mode
// has no such variable, so the chart's own pastel `light` shows, as before.
export const metric = (name, light) => `var(--metric-${name}, ${light})`
// The same for a category colour: tone('mint', '#9fd4bd') is the dark data colour, or the pastel in light mode.
export const tone = (name, light) => `var(--tone-${name}, ${light})`
