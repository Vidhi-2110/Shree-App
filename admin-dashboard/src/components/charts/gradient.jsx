// Pastel stat cards: a soft two-colour gradient, a little chart on the left, the value on the right.
import { Area, AreaChart, Bar, BarChart, Line, LineChart, ResponsiveContainer } from 'recharts'

export const GRADIENTS = {
  pink: ['#f4d2e2', '#e2a3c4'],
  purple: ['#d9cef0', '#a998d6'],
  sky: ['#cde3f4', '#9dbfe2'],
  peach: ['#f7e3bd', '#efba96'],
}

// type: 'bars' | 'area' | 'line'. data: [{ value }] (the picture only; the number is `value`).
export function GradientStat({ title, value, sub, tone = 'pink', type = 'bars', data = [], negative = false }) {
  const [from, to] = GRADIENTS[tone]
  const white = 'rgba(255,255,255,0.92)'
  return (
    <div className="relative flex h-40 flex-col justify-between overflow-hidden rounded-3xl p-6 text-brand-navy shadow-card"
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
      {/* the soft outline circle in the corner */}
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-44 w-44 rounded-full border border-white/60" />
      <p className="relative text-[14px] font-bold">{title}</p>
      <div className="relative flex items-end justify-between gap-3">
        <div className="h-16 w-1/2 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            {type === 'bars' ? (
              <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barCategoryGap="22%">
                <Bar dataKey="value" fill={white} radius={[2, 2, 0, 0]} isAnimationActive={false} />
              </BarChart>
            ) : type === 'area' ? (
              <AreaChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <Area dataKey="value" type="monotone" stroke={white} strokeWidth={1.5} fill="rgba(255,255,255,0.4)" isAnimationActive={false} />
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
                <Line dataKey="value" type="monotone" stroke={white} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
        <div className="text-right">
          <p className={`text-[28px] font-extrabold leading-tight ${negative ? 'text-brand-pink-strong' : ''}`}>{value}</p>
          {sub && <p className="text-xs text-brand-navy/70">{sub}</p>}
        </div>
      </div>
    </div>
  )
}
