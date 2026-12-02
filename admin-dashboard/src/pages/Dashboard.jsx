import { useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Activity, Clock, MessageSquare, Users } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '../components/ui/Card.jsx'
import Loader from '../components/ui/Loader.jsx'
import Button from '../components/ui/Button.jsx'
import Table from '../components/ui/Table.jsx'
import FilterBar, { useFilters } from '../components/ui/FilterBar.jsx'
import { MiniBars, Segments, dayLabel } from '../components/charts/mini.jsx'
import { GradientStat } from '../components/charts/gradient.jsx'
import { getDashboard } from '../services/endpoints.js'
import { toCsv, saveFile } from '../utils/file.js'
import { num } from '../utils/format.js'
import { useAuth } from '../context/AuthContext.jsx'
import { levelOf } from '../utils/roles.js'

// Pastel palette (see index.css). Each has a soft colour and a deeper one for text and icons.
const PINK = '#e8a3bf', PINK_STRONG = '#d9789f'
const PURPLE = '#a597d3', PURPLE_STRONG = '#8873c6'
const SKY_STRONG = '#6a9ad4'
const AMBER = '#f2d894', AMBER_STRONG = '#e0b351'
const DONUT = [PURPLE, PINK, AMBER]
const MARKET_COLORS = ['bg-brand-mint', 'bg-brand-peach']

// 43600 -> 43.6k
const thousands = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n))
const pct = (v) => (v == null ? '—' : `${v.toFixed(1)}%`)
// A soft coloured pill with the percentage, then how many people that is: "41.2% (486)".
const PILLS = { day1: ['#e5def5', '#6b58b0'], day7: ['#f8dbe7', '#c3567f'], day30: ['#d7efe4', '#2f8a63'] }
const back = (r, k) => (r[k] == null ? '—' : (
  <span className="flex items-center gap-2">
    <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: PILLS[k][0], color: PILLS[k][1] }}>{pct(r[k])}</span>
    <span className="text-slate-600">({num(Math.round((r.users * r[k]) / 100))})</span>
  </span>
))
const retentionColumns = [
  { key: 'week', label: 'Week' },
  { key: 'users', label: 'Users', sortable: true, render: (r) => num(r.users) },
  { key: 'day1', label: 'Day 1', sortable: true, render: (r) => back(r, 'day1') },
  { key: 'day7', label: 'Day 7', sortable: true, render: (r) => back(r, 'day7') },
  { key: 'day30', label: 'Day 30', sortable: true, render: (r) => back(r, 'day30') },
]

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

export default function Dashboard() {
  const filters = useFilters()
  const navigate = useNavigate()
  const { user } = useAuth()
  const seesRevenue = levelOf(user, 'revenue') !== 'none' // the profit tile needs Revenue: view
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['dashboard', filters.params],
    queryFn: () => getDashboard(filters.params),
    placeholderData: (prev) => prev, // keep the old numbers on screen while filters reload
  })

  if (isLoading) return <div className="space-y-6"><FilterBar filters={filters} busy={false} /><Loader /></div>

  const kpi = (title) => data.kpis.find((k) => k.title === title) ?? { value: '—', sub: '' }
  const tail = (series) => series.slice(-14)
  const trend = data.charts.dau.map((d, i) => ({ date: d.date, dau: d.value, signups: data.charts.signups[i]?.value ?? 0 }))
  const gender = data.splits.Gender
  const profit = kpi('Profit this month')
  const totalUsers = Number(String(kpi('Total users').value).replace(/[^\d]/g, ''))

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} busy={isFetching && !isLoading} />

      {/* The big card and the donut */}
      <div className="grid gap-6 xl:grid-cols-3">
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

        <Card title="Gender" subtitle="Share of users">
          <div className="relative h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={gender} dataKey="value" nameKey="label" innerRadius="64%" outerRadius="94%" startAngle={90} endAngle={-270} paddingAngle={0} stroke="none" isAnimationActive={false}>
                  {gender.map((g, i) => <Cell key={g.label} fill={DONUT[i % DONUT.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v}%`, n]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-3xl font-extrabold text-brand-navy">{thousands(totalUsers)}</p>
              <p className="text-xs text-slate-400">total users</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 divide-x divide-[#f0eaf7] text-center">
            {gender.map((g, i) => (
              <div key={g.label} className="px-2">
                <p className="text-2xl font-extrabold text-brand-navy">{g.value}<sup className="text-sm">%</sup></p>
                <p className="flex items-center justify-center gap-1 text-xs text-slate-400"><span className="h-2 w-2 rounded-full" style={{ background: DONUT[i % DONUT.length] }} />{g.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Pastel stat cards */}
      <div className={`grid gap-6 sm:grid-cols-2 ${seesRevenue ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
        <GradientStat tone="pink" type="bars" title="AI cost today" value={kpi('AI cost today').value} sub={kpi('AI cost today').sub} data={tail(data.charts.aiCost)} />
        <GradientStat tone="purple" type="area" title="Passes running" value={kpi('Passes running').value} sub={kpi('Passes running').sub} data={tail(data.charts.signups)} />
        <GradientStat tone="sky" type="line" title="AI cost per active user" value={kpi('AI cost per active user').value} sub={kpi('AI cost per active user').sub} data={tail(data.charts.dau)} />
        {seesRevenue && (
          <GradientStat tone="peach" type="bars" title="Profit this month" value={profit.value} sub={profit.sub} negative={profit.negative} data={tail(data.charts.messages)} />
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <MiniBars title="Daily active users" data={data.charts.dau} color="#c4b8e6" strong="#8f7bc4" />
        <MiniBars title="Messages per day" data={data.charts.messages} color="#efc3d4" strong="#d9789f" />
        <MiniBars title="Sign-ups per day" data={data.charts.signups} color="#b8dfcd" strong="#5eb08f" />
        <MiniBars title="AI cost per day ($)" data={data.charts.aiCost} format={(v) => `$${v}`} color="#bfd8ef" strong="#6a9ad4" />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <Card title="Users by last message" subtitle="As of now (not the dates above). Click a group to see its users." className="xl:col-span-2">
          <Segments items={data.lastMessage}
            onSelect={(g) => navigate(`/users?group=${encodeURIComponent(g.group)}${filters.market !== 'all' ? `&market=${filters.market}` : ''}`)} />
        </Card>
        <Card title="Splits">
          <div className="space-y-6">
            {Object.entries(data.splits).filter(([name]) => name !== 'Gender').map(([name, items]) => (
              <div key={name}>
                <p className="mb-2 text-sm font-bold text-brand-navy">{name}</p>
                <Segments items={items} suffix="%" colors={name === 'Market' ? MARKET_COLORS : undefined} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Retention by sign-up week" subtitle="Users and how many came back on day 1, 7 and 30">
        <Table columns={retentionColumns} rows={data.retention} searchable={false} />
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{data.retention.length} rows · click a heading to sort</span>
          <Button variant="secondary" onClick={() => saveFile('retention.csv', toCsv(data.retention))}>Export CSV</Button>
        </div>
      </Card>
    </div>
  )
}
