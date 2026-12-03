import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/context/AuthContext'
import { useUpdateProfile } from '@/features/auth/hooks/useUpdateProfile'

// Your profile, opened from the menu under your name. Only the name can be changed; the email is your sign-in.
export default function ProfileDialog({ open, onClose }) {
  if (!open) return null
  return <Inner onClose={onClose} />
}

function Inner({ onClose }) {
  const { user, updateUser } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const save = useUpdateProfile()

  return (
    <Modal open onClose={onClose} title="Your profile">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ name }, { onSuccess: (p) => updateUser({ name: p.name }) }) }}>
        <Input label="Name" required value={name} onChange={(e) => { save.reset(); setName(e.target.value) }} />
        <Input label="Email" type="email" value={user?.email ?? ''} readOnly disabled />
        <p className="text-xs text-slate-500">Your email is your sign-in, so it can&apos;t be changed here. Role: {user?.role}.</p>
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
