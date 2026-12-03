import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import TableFooter from '@/components/ui/TableFooter'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { useAuth } from '@/context/AuthContext'
import { useUserPayments } from '@/features/users/hooks/useUserPayments'
import { canChange, levelOf } from '@/lib/permissions'
import { dateTime } from '@/lib/format'

// Each payment: when, pass, paid, through, status (refunded by whom, test marked) and pass time. People who may see
// Revenue see this card; a refund (Revenue: change) is only for a payment the server marks refundable (our own checkout).
export default function PaymentsCard({ user, onAction }) {
  const { user: me } = useAuth()
  const allowed = levelOf(me, 'revenue') !== 'none'
  const query = useUserPayments(user.id, allowed)
  if (!allowed) return null
  const canRefund = canChange(me, 'revenue')

  const columns = [
    { key: 'when', label: 'When', sortable: true, render: (r) => dateTime(r.when) },
    { key: 'plan', label: 'Plan' },
    { key: 'paid', label: 'Paid' },
    { key: 'through', label: 'Through' },
    {
      key: 'status', label: 'Status',
      render: (r) => (
        <span className="flex flex-wrap items-center gap-1">
          <Badge status={r.status} tone={r.status === 'refunded' ? 'gray' : undefined} />
          {r.status === 'refunded' && r.refundedBy && <span className="text-xs text-slate-500">by {r.refundedBy}</span>}
          {r.test && <Badge tone="yellow">test</Badge>}
        </span>
      ),
    },
    { key: 'time', label: 'Pass time', render: (r) => (r.from ? <span>{dateTime(r.from)} → {dateTime(r.to)} <Badge status={r.pass} /></span> : '—') },
    {
      key: 'refund', label: '',
      render: (r) => canRefund && r.canRefund && (
        <Button variant="danger" onClick={() => onAction({
          action: 'refund', title: `Refund ${r.paid}`, danger: true, payload: { paymentId: r.id },
          note: `The whole ${r.paid} goes back through Razorpay to the original method, and the ${r.plan} pass it bought is removed.`,
        })}>Refund</Button>
      ),
    },
  ]

  return (
    <Card title="Payments">
      <QueryBoundary query={query}>
        {(rows) => (
          <>
            <Table columns={columns} rows={rows} searchable={false} emptyTitle="No payments" />
            <TableFooter rows={rows} />
          </>
        )}
      </QueryBoundary>
    </Card>
  )
}
