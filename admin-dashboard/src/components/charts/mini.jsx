// Compact charts shared by Dashboard and AI Usage.
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import Card from '../ui/Card.jsx'
import { num } from '../../utils/format.js'

const BAR_COLORS = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-400', 'bg-rose-400', 'bg-slate-400']

export const dayLabel = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Simple one-series bar chart. data: [{ date, value }]
export function MiniBars({ title, data, format = num, height = 'h-32', note = true }) {
  const max = Math.max(0, ...data.map((d) => d.value))
  return (
    <Card title={title}>
      {note && <p className="-mt-2 mb-2 text-xs text-slate-500">most in a day: {format(max)}</p>}
      <div className={height}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
            <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 10 }} interval="preserveStartEnd" tickLine={false} />
            <YAxis hide domain={[0, 'auto']} />
            <Tooltip labelFormatter={dayLabel} formatter={(v) => format(v)} />
            <Bar dataKey="value" fill="#6366f1" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

// Stacked horizontal bar + legend. items: [{ label, value, hint? }]
// onSelect(item): makes each segment and legend entry clickable (for example to open a filtered list).
export function Segments({ items, suffix = '', onSelect }) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1
  const Tag = onSelect ? 'button' : 'div'
  const act = (s) => (onSelect ? { type: 'button', onClick: () => onSelect(s) } : {})
  return (
    <>
      <div className="flex h-5 overflow-hidden rounded-full bg-slate-100">
        {items.map((s, i) => (
          <Tag key={s.label} {...act(s)} className={`${BAR_COLORS[i % BAR_COLORS.length]} ${onSelect ? 'cursor-pointer hover:brightness-110' : ''}`}
            style={{ width: `${(s.value / total) * 100}%` }} title={`${s.label}: ${num(s.value)}`} aria-label={`${s.label}: ${num(s.value)}`} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {items.map((s, i) => (
          <Tag key={s.label} {...act(s)} className={`flex items-center gap-1.5 ${onSelect ? 'cursor-pointer hover:text-slate-900 hover:underline' : ''}`}>
            <span className={`h-2.5 w-2.5 rounded-sm ${BAR_COLORS[i % BAR_COLORS.length]}`} />
            {s.label}{s.hint ? ` ${s.hint}` : ''} · {num(s.value)}{suffix}
          </Tag>
        ))}
      </div>
    </>
  )
}
