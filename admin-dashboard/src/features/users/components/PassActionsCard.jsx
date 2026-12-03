import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { canChange } from '@/lib/permissions'

// Extend by ... hours, give a complimentary pass, end the live pass. People who may change Plans see this; each needs a reason.
export default function PassActionsCard({ user, onAction }) {
  const { user: me } = useAuth()
  if (!canChange(me, 'plans')) return null

  return (
    <Card title="Pass actions (reason required, logged)">
      <div className="grid max-w-xl gap-2">
        <Button variant="secondary" disabled={!user.passLive} onClick={() => onAction({ action: 'extend', title: 'Extend the live pass' }, { hours: 24 })}>Extend by … hours</Button>
        <Button variant="secondary" onClick={() => onAction({
          action: 'complimentary', title: 'Give a complimentary pass',
          note: "It lasts the plan's length and starts now, or when their live pass ends.",
        })}>Give a complimentary pass</Button>
        <Button variant="danger" disabled={!user.passLive} onClick={() => onAction({ action: 'endPass', title: 'End the live pass', danger: true })}>End the live pass</Button>
      </div>
      <p className="mt-3 text-xs text-slate-500">Refunds go back through Razorpay to the original method (Payments above). Card and UPI details are never stored by us.</p>
    </Card>
  )
}
