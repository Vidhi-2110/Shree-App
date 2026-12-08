// Pastel stat cards: a soft two-colour gradient, a little chart on the left, the value on the right.
// Dark mode (.stat-card in index.css): the card colour fading into the metric's colour, the chart and a badge in it.
import { Area, AreaChart, Bar, BarChart, Cell, Line, LineChart, ResponsiveContainer } from 'recharts'

const GRADIENTS = {
  pink: ['#f4d2e2', '#e2a3c4'],
  purple: ['#d9cef0', '#a998d6'],
  sky: ['#cde3f4', '#9dbfe2'],
  peach: ['#f7e3bd', '#efba96'],
}

// type: 'bars' | 'area' | 'line'. data: [{ value }] (the picture only; the number is `value`).
// metric: the dark-mode colour (index.css --metric-*). highlight: the one mint-to-lime card in dark mode.
export function GradientStat({ title, value, sub, tone = 'pink', metric, highlight = false, type = 'bars', data = [], negative = false }) {
  const [from, to] = GRADIENTS[tone]
  const ink = 'var(--stat-ink)'
  const fillId = `stat-fill-${metric ?? tone}`
  return (
    <div className={`stat-card ${highlight ? 'stat-card-highlight' : ''} relative flex h-40 flex-col justify-between overflow-hidden rounded-3xl p-6 text-brand-navy shadow-card`}
      style={{ '--from': from, '--to': to, '--tone': `var(--metric-${metric})` }}>
      {/* the soft outline circle in the corner */}
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-44 w-44 rounded-full border border-white/60 dark:border-line" />
      <p className="relative text-[14px] font-bold">{title}</p>
      <div className="relative flex items-end justify-between gap-3">
        <div className="bars-hover h-16 w-1/2 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            {type === 'bars' ? (
              <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barCategoryGap="22%">
                <Bar dataKey="value" fill={ink} radius={[2, 2, 0, 0]} isAnimationActive={false}>
                  {data.map((d, i) => <Cell key={i} fill={i === data.length - 1 ? 'var(--stat-latest)' : ink} />)}
                </Bar>
              </BarChart>
            ) : type === 'area' ? (
              <AreaChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                    <stop className="stat-fill-top" offset="0" />
                    <stop className="stat-fill-bottom" offset="1" />
                  </linearGradient>
                </defs>
                <Area dataKey="value" type="monotone" stroke={ink} strokeWidth={1.5} fill={`url(#${fillId})`} isAnimationActive={false} />
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
                <Line dataKey="value" type="monotone" stroke={ink} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
        <div className="text-right">
          <p className={`text-[28px] font-extrabold leading-tight ${negative ? 'text-brand-pink-strong' : ''}`}>{value}</p>
          {sub && (
            <p className="text-xs text-brand-navy/70 dark:mt-1 dark:inline-block dark:rounded-lg dark:bg-(--stat-badge) dark:px-2 dark:py-0.5 dark:leading-snug dark:font-semibold dark:text-night-badge-ink">
              {sub}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
