import { useState } from 'react'
import { Link } from 'react-router'
import Card from '@/components/ui/Card'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { dateTime, num } from '@/lib/format'
import { useUser } from '@/features/users/hooks/useUser'
import Facts from '@/features/users/components/Facts'
import PaymentsCard from '@/features/users/components/PaymentsCard'
import PassActionsCard from '@/features/users/components/PassActionsCard'
import UserActionDialog from '@/features/users/components/UserActionDialog'

// Beside the Plans page's passes list (exported from index.js): the buyer's live pass, their payments (with Refund for Revenue: change) and the pass actions
// (Plans: change). The same pieces as the user's own page, so both behave alike.
export default function BuyerPanel({ userId, onClose }) {
  const query = useUser(userId)
  return (
    <Card>
      <QueryBoundary query={query}>
        {(u) => <BuyerBody buyer={u} onClose={onClose} />}
      </QueryBoundary>
    </Card>
  )
}

function BuyerBody({ buyer: u, onClose }) {
  const [dialog, setDialog] = useState(null)
  const open = (d, defaults) => setDialog({ ...d, defaults })
  const facts = [
    ['Live pass', u.passLive ? u.plan : 'none'], ['Ends', u.passUntil ? dateTime(u.passUntil) : '—'],
    ['Messages used', u.messagesUsed == null ? '—' : `${num(u.messagesUsed)}${u.messageLimit ? ` of ${num(u.messageLimit)}` : ''}`],
    ['Passes bought', u.purchases], ['Paid so far', u.paid],
  ]

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{u.email}</h3>
        <button className="text-sm text-indigo-600 underline" onClick={onClose}>Close ✕</button>
      </div>
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 p-3"><Facts rows={facts} /></div>
        <Link to={`/users/${u.id}`} className="block text-sm text-indigo-600 underline">Open the user&apos;s page →</Link>
        <PaymentsCard user={u} onAction={open} />
        <PassActionsCard user={u} onAction={open} />
        <p className="text-xs text-slate-500">Card or UPI details are never shown (the stores and Razorpay keep them), and neither is chat content.</p>
      </div>
      <UserActionDialog user={u} dialog={dialog} onClose={() => setDialog(null)} />
    </>
  )
}
