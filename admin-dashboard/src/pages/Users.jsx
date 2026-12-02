import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import { Chip } from '../components/ui/FilterBar.jsx'
import { Input, Select } from '../components/ui/Input.jsx'
import { USER_STATUSES, PLAN_NAMES } from '../config/reports.js'
import { getUsers } from '../services/endpoints.js'
import { toCsv, saveFile } from '../utils/file.js'
import { dateOnly, dateTime, num } from '../utils/format.js'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const GROUPS = ['active', 'cooling', 'inactive', 'dormant', 'never started']
const SORTS = [
  { value: 'lastActive', label: 'Last active' }, { value: 'signedUp', label: 'Signed up' },
  { value: 'messages', label: 'Messages' }, { value: 'cost30d', label: 'Cost 30 days' }, { value: 'costAll', label: 'Cost all time' },
]
const any = (label, list) => [{ value: '', label }, ...list]
const usd = (v) => `$${v.toFixed(4)}`
const empty = { q: '', group: '', status: '', gender: '', plan: '', from: '', to: '', sort: 'lastActive' }

const columns = [
  { key: 'email', label: 'User', sortable: true },
  { key: 'signedUp', label: 'Signed up', sortable: true, render: (r) => <span className="whitespace-nowrap">{dateOnly(r.signedUp)}</span> },
  { key: 'lastActive', label: 'Last active', sortable: true, render: (r) => <span className="whitespace-nowrap">{r.lastActive ? dateTime(r.lastActive) : '—'}</span> },
  { key: 'activity', label: 'Activity', sortable: true },
  { key: 'plan', label: 'Plan', sortable: true, render: (r) => <Badge tone="blue">{r.plan}</Badge> },
  { key: 'messages', label: 'Messages', sortable: true, render: (r) => num(r.messages) },
  { key: 'inputTokens', label: 'Input tok.', sortable: true, render: (r) => num(r.inputTokens) },
  { key: 'outputTokens', label: 'Output tok.', sortable: true, render: (r) => num(r.outputTokens) },
  { key: 'cost30d', label: 'Cost 30 d', sortable: true, render: (r) => usd(r.cost30d) },
  { key: 'costAll', label: 'Cost all', sortable: true, render: (r) => usd(r.costAll) },
  { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge status={r.status} /> },
]

export default function Users() {
  const navigate = useNavigate()
  const [sp] = useSearchParams() // e.g. /users?group=active&market=india, from the Dashboard
  const start = { ...empty, group: GROUPS.includes(sp.get('group')) ? sp.get('group') : '' }
  const [market, setMarket] = useState(['india', 'overseas'].includes(sp.get('market')) ? sp.get('market') : 'all')
  const [draft, setDraft] = useState(start)
  const [applied, setApplied] = useState(start)
  const set = (k) => (e) => setDraft({ ...draft, [k]: e.target.value })

  const params = { ...applied, market }
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['users', params],
    queryFn: () => getUsers(params),
    placeholderData: (prev) => prev,
  })
  const rows = data ?? []

  return (
    <div className="space-y-4">
      <div className="chip-group">
        {MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => setMarket(v)}>{l}</Chip>)}
      </div>

      <Card>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => { e.preventDefault(); setApplied(draft) }}>
          <Input className="lg:col-span-2" label="Search" placeholder="Exact user ID or email" value={draft.q} onChange={set('q')} />
          <Select label="Activity group" value={draft.group} onChange={set('group')} options={any('Any group', GROUPS)} />
          <Select label="Status" value={draft.status} onChange={set('status')} options={any('Any status', USER_STATUSES)} />
          <Select label="Gender" value={draft.gender} onChange={set('gender')} options={any('Any gender', ['male', 'female'])} />
          <Select label="Plan" value={draft.plan} onChange={set('plan')} options={any('Any plan', PLAN_NAMES)} />
          <Input label="Signed up from" type="date" value={draft.from} onChange={set('from')} />
          <Input label="Signed up to" type="date" value={draft.to} onChange={set('to')} />
          <Select label="Sort by" value={draft.sort} onChange={set('sort')} options={SORTS} />
          <div className="flex items-end gap-2 lg:col-span-3">
            <Button type="submit">Search</Button>
            <Button type="button" variant="secondary" onClick={() => { setDraft(empty); setApplied(empty) }}>Clear</Button>
          </div>
        </form>
        <p className="mt-3 text-xs text-slate-500">
          Activity by last message: Active ≤ 7 days · Cooling 8–30 · Inactive 31–90 · Dormant 90+ · Never started (under 3 messages).
          Tokens and cost include chat and memory work. No chat content anywhere in the admin.
        </p>
      </Card>

      <p className="text-sm text-slate-500">{rows.length} users{isFetching && !isLoading ? ' · updating…' : ''}</p>
      <Card>
        <Table columns={columns} rows={rows} loading={isLoading} searchable={false} pageSize={50}
          onRowClick={(r) => navigate(`/users/${r.id}`)} emptyTitle="No users found" />
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{rows.length} rows · click a heading to sort · click a row to open the user</span>
          <Button variant="secondary" onClick={() => saveFile('users.csv', toCsv(rows))}>Export CSV</Button>
        </div>
      </Card>
    </div>
  )
}
