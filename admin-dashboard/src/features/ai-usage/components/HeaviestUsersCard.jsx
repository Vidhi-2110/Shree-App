import { useNavigate } from 'react-router'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import ExportFooter from '@/components/ui/ExportFooter'
import { num } from '@/lib/format'

const usd = (v) => `$${Number(v).toFixed(4)}`

const columns = [
  { key: 'user', label: 'User', sortable: true },
  { key: 'plan', label: 'Plan', sortable: true, render: (r) => <Badge tone="blue">{r.plan}</Badge> },
  { key: 'input30', label: 'Input 30 d', sortable: true, render: (r) => num(r.input30) },
  { key: 'output30', label: 'Output 30 d', sortable: true, render: (r) => num(r.output30) },
  { key: 'cost30d', label: 'Cost 30 d', sortable: true, render: (r) => usd(r.cost30d) },
  { key: 'inputAll', label: 'Input all', sortable: true, render: (r) => num(r.inputAll) },
  { key: 'outputAll', label: 'Output all', sortable: true, render: (r) => num(r.outputAll) },
  { key: 'costAll', label: 'Cost all', sortable: true, render: (r) => usd(r.costAll) },
]

// The top 20 users by cost (masked emails only), for fair use and plan design. A row opens User details.
export default function HeaviestUsersCard({ rows }) {
  const navigate = useNavigate()
  return (
    <Card title="Heaviest users: top 20 by cost (for fair use and plans)">
      <Table columns={columns} rows={rows} searchable={false} pageSize={20} onRowClick={(r) => navigate(`/users/${r.id}`)} emptyTitle="No users yet" />
      <ExportFooter rows={rows} file="heaviest-users.csv" />
    </Card>
  )
}
