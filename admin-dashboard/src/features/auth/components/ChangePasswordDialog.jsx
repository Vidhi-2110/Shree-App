import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useChangePassword } from '@/features/auth/hooks/useChangePassword'

// Under your name: the current password and a new one (12+ characters).
export default function ChangePasswordDialog({ open, onClose }) {
  const [f, setF] = useState({ current: '', next: '' })
  const save = useChangePassword()
  const reset = () => { save.reset(); setF({ current: '', next: '' }) }
  const close = () => { reset(); onClose() }

  return (
    <Modal open={open} onClose={close} title="Change your password">
      {save.isSuccess ? (
        <div className="space-y-4">
          <p role="status" className="text-sm text-green-700">Your password is changed.</p>
          <div className="flex justify-end"><Button onClick={close}>Close</Button></div>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ currentPassword: f.current, newPassword: f.next }, { onSuccess: () => setF({ current: '', next: '' }) }) }}>
          <Input label="Current password" type="password" autoComplete="current-password" required value={f.current}
            onChange={(e) => setF({ ...f, current: e.target.value })} />
          <Input label="New password (12+ characters)" type="password" autoComplete="new-password" required minLength={12} value={f.next}
            onChange={(e) => setF({ ...f, next: e.target.value })} />
          {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>Change password</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
