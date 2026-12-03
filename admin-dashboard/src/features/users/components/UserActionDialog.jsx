import ReasonDialog from '@/components/ui/ReasonDialog'
import { useAssignablePlans } from '@/features/users/hooks/useAssignablePlans'
import { useUserAction } from '@/features/users/hooks/useUserAction'

// Opens the shared reason dialog for one support action on this user and sends it.
export default function UserActionDialog({ user, dialog, onClose }) {
  const run = useUserAction(user.id)
  const { data: plans = [] } = useAssignablePlans(dialog?.action === 'complimentary')
  const planOptions = plans.filter((p) => p.status === 'active' && p.price > 0 && (p.market === 'both' || p.market === user.market))

  return (
    <ReasonDialog
      dialog={dialog} market={user.market} planOptions={planOptions} pending={run.isPending} error={run.error}
      onClose={onClose}
      onSubmit={(payload) => run.mutate({ action: dialog.action, payload }, { onSuccess: onClose })}
    />
  )
}
