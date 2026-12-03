import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import ExportFooter from '@/components/ui/ExportFooter'
import { dateTime } from '@/lib/format'

const columns = [
  { key: 'model', label: 'Model' },
  { key: 'platform', label: 'Platform' },
  { key: 'lastSeen', label: 'Last seen', render: (r) => (r.lastSeen ? dateTime(r.lastSeen) : '—') },
  { key: 'signedIn', label: 'Signed in', render: (r) => <Badge tone={r.signedIn ? 'green' : 'gray'}>{r.signedIn ? 'yes' : 'no'}</Badge> },
]

// The user's phones: model, platform, last seen, signed in.
export default function PhonesCard({ user }) {
  return (
    <Card title="Phones">
      <Table columns={columns} rows={user.phones.map((p, i) => ({ ...p, id: i }))} searchable={false} emptyTitle="No phones" />
      <ExportFooter rows={user.phones} file={`phones-${user.id}.csv`} />
    </Card>
  )
}
