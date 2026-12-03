import { Activity, Clock, MessageSquare, Users } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '@/components/ui/Card'
import { dayLabel } from '@/lib/chart'
import { num } from '@/lib/format'
import { AMBER_STRONG, PINK, PINK_STRONG, PURPLE, PURPLE_STRONG, SKY_STRONG } from '@/features/dashboard/components/palette'

const Legend = ({ color, children }) => (
  <span className="flex items-center gap-1.5 text-xs text-slate-400"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{children}</span>
)

// One of the four small figures under the big chart: a pastel circle with a deeper icon, a label, a value.
function Mini({ icon: Icon, bg, color, label, value }) {
  return (
    <div className="flex items-center gap-3 px-6 py-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: bg, color }}><Icon size={17} /></span>
      <div className="min-w-0">
        <p className="text-[11px] leading-tight text-slate-400">{label}</p>
        <p className="text-[15px] font-bold text-brand-navy">{value}</p>
      </div>
    </div>
  )
}

// The big card: the headline numbers, the active-users and sign-ups chart, and four small figures underneath.
export default function OverviewCard({ data }) {
  const kpi = (title) => data.kpis.find((k) => k.title === title) ?? { value: '—', sub: '' }
  const trend = data.charts.dau.map((d, i) => ({ date: d.date, dau: d.value, signups: data.charts.signups[i]?.value ?? 0 }))

  return (
    <Card className="!p-0 xl:col-span-2">
      <div className="grid lg:grid-cols-[14rem_1fr]">
        <div className="flex flex-col gap-5 p-6">
          <div>
            <h3 className="text-[15px] font-bold text-brand-navy">Dashboard</h3>
            <p className="text-xs text-slate-400">Overview of {dayLabel(data.from)} to {dayLabel(data.to)}</p>
          </div>
          <div>
            <p className="text-[28px] font-extrabold leading-tight text-brand-navy">{kpi('Total users').value}</p>
            <p className="text-xs text-slate-400">Total users · {kpi('Total users').sub}</p>
          </div>
          <div>
            <p className="text-[28px] font-extrabold leading-tight text-brand-navy">{kpi('New sign-ups').value}</p>
            <p className="text-xs text-slate-400">New sign-ups {kpi('New sign-ups').sub}</p>
          </div>
          <div>
            <p className="text-[28px] font-extrabold leading-tight text-brand-navy">{kpi('Avg session').value}</p>
            <p className="text-xs text-slate-400">Average session</p>
          </div>
        </div>
        <div className="min-w-0 p-6 pl-0">
          <div className="mb-2 flex justify-end gap-4"><Legend color={PINK}>Active users</Legend><Legend color={PURPLE}>Sign-ups</Legend></div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gPink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={PINK} stopOpacity={0.45} /><stop offset="1" stopColor={PINK} stopOpacity={0} /></linearGradient>
                  <linearGradient id="gPurple" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={PURPLE} stopOpacity={0.4} /><stop offset="1" stopColor={PURPLE} stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="#eee9f6" vertical={false} />
                <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 11, fill: '#9aa0b8' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis yAxisId="l" tick={{ fontSize: 11, fill: '#9aa0b8' }} tickLine={false} axisLine={false} width={42} />
                <YAxis yAxisId="r" orientation="right" hide />
                <Tooltip labelFormatter={dayLabel} formatter={(v, n) => [num(v), n]} />
                <Area yAxisId="l" dataKey="dau" name="Active users" type="monotone" stroke={PINK} strokeWidth={2} fill="url(#gPink)" dot={false} activeDot={{ r: 4 }} />
                <Area yAxisId="r" dataKey="signups" name="Sign-ups" type="monotone" stroke={PURPLE} strokeWidth={2} fill="url(#gPurple)" dot={false} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="grid divide-[#f0eaf7] border-t border-[#f0eaf7] sm:grid-cols-2 sm:divide-x xl:grid-cols-4">
        <Mini icon={Users} bg="#f8dbe7" color={PINK_STRONG} label="Daily active users" value={kpi('Daily active users').value} />
        <Mini icon={Activity} bg="#e5def5" color={PURPLE_STRONG} label="Monthly active users" value={kpi('Monthly active users').value} />
        <Mini icon={MessageSquare} bg="#dbe9f7" color={SKY_STRONG} label="Messages today" value={kpi('Messages today').value} />
        <Mini icon={Clock} bg="#fbeecb" color={AMBER_STRONG} label="Messages per active user" value={kpi('Messages per active user').value} />
      </div>
    </Card>
  )
}
