import ConfirmDialog from '@/components/ui/ConfirmDialog'

const TEXT = {
  off: ['Turn off', (m) => `${m.name} (${m.email}) is signed out everywhere and can't sign in until you turn them back on.`, true],
  on: ['Turn on', (m) => `${m.name} (${m.email}) can sign in again.`, false],
  reset: ['Reset', (m) => `${m.name}'s password stops working, and a new one-time link (48 hours) is emailed to ${m.email}.`, true],
}

// Confirm turning someone off or on, or resetting their password. confirm = { kind, member } or null.
export default function TeamActionDialog({ confirm, loading, onConfirm, onClose }) {
  const [label, message, danger] = confirm ? TEXT[confirm.kind] : ['', () => '', false]
  return (
    <ConfirmDialog open={!!confirm} onClose={onClose} onConfirm={() => onConfirm(confirm)} loading={loading} danger={danger}
      title={confirm ? `${label} · ${confirm.member.name}` : ''} message={confirm ? message(confirm.member) : ''} confirmLabel={label} />
  )
}
