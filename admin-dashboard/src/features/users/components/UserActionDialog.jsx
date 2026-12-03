import { useNavigate } from 'react-router'
import ReasonDialog from '@/components/ui/ReasonDialog'
import { usePlanChoices } from '@/features/users/hooks/usePlanChoices'
import { useUserAction } from '@/features/users/hooks/useUserAction'

// Opens the shared reason dialog for one support action on this user and sends it. A deleted account is gone, so the
// page goes back to the list.
export default function UserActionDialog({ user, dialog, onClose }) {
  const navigate = useNavigate()
  const run = useUserAction(user.id)
  const planOptions = usePlanChoices().filter((p) => p.onSale && p.market === user.market)

  return (
    <ReasonDialog
      dialog={dialog} market={user.market} planOptions={planOptions} pending={run.isPending} error={run.error}
      onClose={onClose}
      onSubmit={(payload) => run.mutate({ action: dialog.action, payload }, {
        onSuccess: () => { onClose(); if (dialog.action === 'delete') navigate('/users') },
      })}
    />
  )
}
