import { useState } from 'react'
import { Link } from 'react-router'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import ExportFooter from '@/components/ui/ExportFooter'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { dateTime, num } from '@/lib/format'
import { usePassBuyer } from '@/features/plans/hooks/usePassBuyer'
import PassActionDialog from '@/features/plans/components/PassActionDialog'

// Beside the passes list: the buyer's live pass, payments (with Refund) and the pass actions (people who may change Plans).
export default function BuyerPanel({ userId, canChange, onClose }) {
  const query = usePassBuyer(userId)
  return (
    <Card>
      <QueryBoundary query={query}>
        {(u) => <BuyerBody buyer={u} canChange={canChange} onClose={onClose} />}
      </QueryBoundary>
    </Card>
  )
}

function BuyerBody({ buyer: u, canChange, onClose }) {
  const [dialog, setDialog] = useState(null)
  const live = u.payments.find((p) => p.pass === 'live')
  const open = (d, defaults) => setDialog({ ...d, defaults })

  const columns = [
    { key: 'when', label: 'When', render: (r) => <span className="whitespace-nowrap">{dateTime(r.when)}</span> },
    { key: 'plan', label: 'Pass' },
    { key: 'paid', label: 'Paid', render: (r) => `₹${num(r.paid)}` },
    { key: 'through', label: 'Through', render: (r) => <span className="whitespace-nowrap">{r.through}{r.test ? ' (test)' : ''}</span> },
    { key: 'pass', label: 'Status', render: (r) => <Badge status={r.pass} /> },
    ...(canChange ? [{
      key: 'refund', label: '',
      render: (r) => r.status === 'paid' && r.paid > 0 && !r.test && r.through.includes('Razorpay') && (
        <Button variant="danger" onClick={() => open({ action: 'refund', title: `Refund ₹${num(r.paid)}`, note: `The whole ₹${num(r.paid)} goes back through Razorpay, and the ${r.plan} pass ends.`, payload: { paymentId: r.id }, danger: true })}>Refund</Button>
      ),
    }] : []),
  ]
  const facts = [
    ['Live pass', live ? live.plan : 'none'], ['Ends', u.planUntil ? dateTime(u.planUntil) : '—'],
    ['Messages left', `${num(u.messagesLeft)} of ${num(u.messagesLimit)}`], ['Passes bought', u.purchases], ['Paid so far', `₹${num(u.paidTotal)}`],
  ]

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{u.email}</h3>
        <button className="text-sm text-indigo-600 underline" onClick={onClose}>Close ✕</button>
      </div>
      <div className="space-y-4">
        <dl className="space-y-1.5 rounded-lg border border-slate-200 p-3 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-4"><dt className="shrink-0 text-slate-500" style={{ width: '8rem' }}>{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        <Link to={`/users/${u.id}`} className="block text-sm text-indigo-600 underline">Open the user&apos;s page →</Link>
        <div>
          <h4 className="mb-1 text-sm font-semibold text-slate-700">Payments</h4>
          <Table columns={columns} rows={u.payments} searchable={false} emptyTitle="No payments" />
          <ExportFooter rows={u.payments} file={`payments-${u.id}.csv`}>{u.payments.length} row{u.payments.length === 1 ? '' : 's'}</ExportFooter>
        </div>
        {canChange && (
          <div>
            <h4 className="mb-1 text-sm font-semibold text-slate-700">Actions (reason required, logged)</h4>
            <div className="grid gap-2">
              <Button variant="secondary" disabled={!u.planUntil} onClick={() => open({ action: 'extend', title: 'Extend by … hours', note: 'The last live or queued pass ends later.' }, { hours: 24 })}>Extend by … hours</Button>
              <Button variant="secondary" onClick={() => open({ action: 'complimentary', title: 'Give a complimentary pass' })}>Give a complimentary pass</Button>
              <Button variant="danger" disabled={!live} onClick={() => open({ action: 'endPass', title: 'End the live pass', note: 'Queued passes start now. No money moves.', danger: true })}>End the live pass</Button>
            </div>
          </div>
        )}
        <p className="text-xs text-slate-500">Card or UPI details are never shown (the stores and Razorpay keep them), and neither is chat content.</p>
      </div>
      <PassActionDialog buyer={u} dialog={dialog} onClose={() => setDialog(null)} />
    </>
  )
}
