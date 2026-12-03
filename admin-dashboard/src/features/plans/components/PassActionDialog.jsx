import ReasonDialog from '@/components/ui/ReasonDialog'
import { usePlans } from '@/features/plans/hooks/usePlans'
import { usePassAction } from '@/features/plans/hooks/usePassAction'

// Opens the shared reason dialog for one pass action on a buyer and sends it.
export default function PassActionDialog({ buyer, dialog, onClose }) {
  const run = usePassAction(buyer.id)
  const { data: plans = [] } = usePlans('all')
  const planOptions = plans.filter((p) => p.status === 'active' && p.price > 0 && (p.market === 'both' || p.market === buyer.market))

  return (
    <ReasonDialog
      dialog={dialog} market={buyer.market} planOptions={planOptions} pending={run.isPending} error={run.error}
      onClose={onClose}
      onSubmit={(payload) => run.mutate({ action: dialog.action, payload }, { onSuccess: onClose })}
    />
  )
}
