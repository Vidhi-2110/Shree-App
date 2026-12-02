import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Modal from './ui/Modal.jsx'
import Button from './ui/Button.jsx'
import { Input } from './ui/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { updateProfile } from '../services/endpoints.js'

// Your profile, opened from the menu under your name. Only the name can be changed; the email is your sign-in.
export default function ProfileModal({ open, onClose }) {
  if (!open) return null
  return <Inner onClose={onClose} />
}

function Inner({ onClose }) {
  const qc = useQueryClient()
  const { user, updateUser } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const save = useMutation({
    mutationFn: () => updateProfile({ name }),
    onSuccess: (p) => { updateUser({ name: p.name }); for (const k of ['team', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }) },
  })

  return (
    <Modal open onClose={onClose} title="Your profile">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        <Input label="Name" required value={name} onChange={(e) => { save.reset(); setName(e.target.value) }} />
        <Input label="Email" type="email" value={user?.email ?? ''} readOnly disabled />
        <p className="text-xs text-slate-500">Your email is your sign-in, so it can't be changed here. Role: {user?.role}.</p>
        {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
        {save.isSuccess && <p role="status" className="text-sm text-green-700">Saved.</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Close</Button>
          <Button type="submit" disabled={save.isPending || !name.trim() || name.trim() === user?.name}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}
