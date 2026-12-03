import Button from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { canChange, isOwner } from '@/lib/permissions'

// Suspend or unsuspend, log out everywhere, change market (owners) and delete the account. Each one opens a reason dialog.
export default function UserActions({ user, onAction }) {
  const { user: me } = useAuth()
  if (!canChange(me, 'users')) return null

  return (
    <div className="flex flex-wrap gap-2">
      {user.status === 'suspended'
        ? <Button variant="secondary" onClick={() => onAction({ action: 'reactivate', title: 'Unsuspend user' })}>Unsuspend</Button>
        : <Button variant="secondary" onClick={() => onAction({ action: 'suspend', title: 'Suspend user', danger: true, note: 'Their app stops working now and their open chat closes.' })}>Suspend</Button>}
      <Button variant="secondary" onClick={() => onAction({ action: 'logout', title: 'Log out everywhere' })}>Log out everywhere</Button>
      {isOwner(me) && <Button variant="secondary" onClick={() => onAction({ action: 'market', title: 'Change market' }, { market: user.market })}>Change market</Button>}
      <Button variant="danger" onClick={() => onAction({ action: 'delete', title: 'Delete account', note: 'Done the same way as when the user deletes their own account: suspended now, then signed out everywhere and their data removed or anonymised within a minute. It cannot be undone.', danger: true })}>Delete account</Button>
    </div>
  )
}
