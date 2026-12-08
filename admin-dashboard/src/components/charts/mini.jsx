// Compact charts shared by Dashboard and AI Usage.
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '@/components/ui/Card'
import { num } from '@/lib/format'
import { AXIS, dayLabel } from '@/lib/chart'

const SEGMENT_COLORS = ['bg-brand-pink', 'bg-brand-purple', 'bg-brand-sky', 'bg-brand-amber', 'bg-segment-rest']


// Simple one-series bar chart. data: [{ date, value }]. Bars are a soft colour; the last one is the deeper colour
// (white in dark mode, as is a hovered bar). color / strong: the two colours (color may be a metric(), see lib/chart). note: the small line under the title.
export function MiniBars({ title, data, format = num, height = 'h-32', note = true, color = '#c4b8e6', strong = '#8f7bc4' }) {
  const max = Math.max(0, ...data.map((d) => d.value))
  return (
    <Card title={title} subtitle={note ? `most in a day: ${format(max)}` : undefined}>
      <div className={`bars-hover ${height}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barCategoryGap="18%">
            <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 10, fill: AXIS }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
            <YAxis hide domain={[0, 'auto']} />
            <Tooltip labelFormatter={dayLabel} formatter={(v) => format(v)} cursor={{ fill: 'rgba(165,151,211,0.12)' }} />
            <Bar dataKey="value" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              {data.map((d, i) => <Cell key={d.date ?? i} fill={i === data.length - 1 ? `var(--bar-latest, ${strong})` : color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

// Stacked horizontal bar + legend. items: [{ label, value, hint? }]
// onSelect(item): makes each segment and legend entry clickable (for example to open a filtered list).
// colors: Tailwind background classes, one per item (defaults to the pastel set).
export function Segments({ items, suffix = '', onSelect, colors = SEGMENT_COLORS }) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1
  const Tag = onSelect ? 'button' : 'div'
  const act = (s) => (onSelect ? { type: 'button', onClick: () => onSelect(s) } : {})
  const color = (i) => colors[i % colors.length]
  return (
    <>
      <div className="flex h-6 gap-0.5 overflow-hidden rounded-full bg-slate-100">
        {items.map((s, i) => (
          <Tag key={s.label} {...act(s)} className={`${color(i)} ${onSelect ? 'cursor-pointer hover:brightness-95' : ''}`}
            style={{ width: `${(s.value / total) * 100}%` }} title={`${s.label}: ${num(s.value)}`} aria-label={`${s.label}: ${num(s.value)}`} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-slate-500 dark:text-night-secondary">
        {items.map((s, i) => (
          <Tag key={s.label} {...act(s)} className={`flex items-center gap-1.5 ${onSelect ? 'cursor-pointer hover:text-brand-navy hover:underline' : ''}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${color(i)}`} />
            {s.label}{s.hint ? ` ${s.hint}` : ''} · {num(s.value)}{suffix}
          </Tag>
        ))}
      </div>
    </>
  )
}
