import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Select, Textarea } from '@/components/ui/Input'
import { useReopenTicket } from '@/features/reported-messages/hooks/useTicketMutations'

// Reopen a closed ticket: a reason and who works on it again (the previous assignee is pre-selected when they still can).
// onSaved(message): the server's sentence (who was emailed).
export default function ReopenDialog({ open, onClose, ticket, assignees, onSaved }) {
  if (!open) return null
  return <Inner onClose={onClose} ticket={ticket} assignees={assignees} onSaved={onSaved} />
}

function Inner({ onClose, ticket, assignees, onSaved }) {
  const still = assignees.some((m) => m.id === ticket.assignedToId)
  const [form, setForm] = useState({ reason: '', assignedTo: still ? ticket.assignedToId : '' })
  const reopen = useReopenTicket(ticket.id)
  const people = [{ value: '', label: 'Choose…' }, ...assignees.map((m) => ({ value: m.id, label: `${m.name} (${m.role})` }))]
  const submit = (e) => {
    e.preventDefault()
    reopen.mutate(form, { onSuccess: (r) => { onSaved(r.message); onClose() } })
  }

  return (
    <Modal open onClose={onClose} title="Reopen ticket">
      <form className="space-y-3" onSubmit={submit}>
        <Textarea label="Why is it being reopened? (5 characters or more)" required minLength={5} maxLength={1000} rows={3} value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        <Select label="Who works on it" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} options={people} />
        {reopen.isError && <p role="alert" className="text-sm text-red-600">{reopen.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={reopen.isPending || form.reason.trim().length < 5 || !form.assignedTo}>Reopen</Button>
        </div>
      </form>
    </Modal>
  )
}
