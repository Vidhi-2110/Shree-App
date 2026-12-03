import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import ExportFooter from '@/components/ui/ExportFooter'
import { useAuth } from '@/context/AuthContext'
import { canChange } from '@/lib/permissions'
import { dateTime, inr } from '@/lib/format'

// Each payment: when, pass, paid, through, status (refunded by whom, test marked) and pass time.
// A refund (people who may change Revenue) is only for a paid payment through our own checkout.
export default function PaymentsCard({ user, onAction }) {
  const { user: me } = useAuth()
  const canRefund = canChange(me, 'revenue')

  const columns = [
    { key: 'when', label: 'When', sortable: true, render: (r) => dateTime(r.when) },
    { key: 'plan', label: 'Plan' },
    { key: 'paid', label: 'Paid', render: (r) => inr(r.paid) },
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
    { key: 'time', label: 'Plan time', render: (r) => `${dateTime(r.from)} → ${dateTime(r.to)}` },
    {
      key: 'refund', label: '',
      render: (r) => canRefund && r.status === 'paid' && r.paid > 0 && !r.test && r.through.includes('Razorpay') && (
        <Button variant="danger" onClick={() => onAction({
          action: 'refund', title: `Refund ${inr(r.paid)}`, danger: true, payload: { paymentId: r.id },
          note: `The whole ${inr(r.paid)} goes back through Razorpay to the original method, and the ${r.plan} pass it bought ends.`,
        })}>Refund</Button>
      ),
    },
  ]

  return (
    <Card title="Payments">
      <Table columns={columns} rows={user.payments} searchable={false} emptyTitle="No payments" />
      <ExportFooter rows={user.payments} file={`payments-${user.id}.csv`} />
    </Card>
  )
}
