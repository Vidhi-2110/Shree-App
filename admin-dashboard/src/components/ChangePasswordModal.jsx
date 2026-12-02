import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Modal from './ui/Modal.jsx'
import Button from './ui/Button.jsx'
import { Input } from './ui/Input.jsx'
import { changePassword } from '../services/endpoints.js'

// Under your name: the current password and a new one (12+ characters).
export default function ChangePasswordModal({ open, onClose }) {
  const qc = useQueryClient()
  const [f, setF] = useState({ current: '', next: '' })
  const save = useMutation({
    mutationFn: () => changePassword({ currentPassword: f.current, newPassword: f.next }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['audit-log'] }); setF({ current: '', next: '' }) },
  })
  const close = () => { save.reset(); setF({ current: '', next: '' }); onClose() }

  return (
    <Modal open={open} onClose={close} title="Change your password">
      {save.isSuccess ? (
        <div className="space-y-4">
          <p role="status" className="text-sm text-green-700">Your password is changed.</p>
          <div className="flex justify-end"><Button onClick={close}>Close</Button></div>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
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
