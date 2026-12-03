import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Select, Textarea } from '@/components/ui/Input'
import { useReopenTicket } from '@/features/reported-messages/hooks/useTicketMutations'

// Reopen a closed ticket: a reason and who to assign it to (the previous assignee is pre-selected).
export default function ReopenDialog({ open, onClose, ticket, assignees }) {
  if (!open) return null
  return <Inner onClose={onClose} ticket={ticket} assignees={assignees} />
}

function Inner({ onClose, ticket, assignees }) {
  const [form, setForm] = useState({ reason: '', assignedTo: ticket.assignedTo ?? '' })
  const reopen = useReopenTicket(ticket.id)
  const people = [
    { value: '', label: 'Choose…' },
    ...(ticket.assignedTo && !assignees.some((m) => m.name === ticket.assignedTo) ? [{ value: ticket.assignedTo, label: ticket.assignedTo }] : []),
    ...assignees.map((m) => ({ value: m.name, label: `${m.name} (${m.role})` })),
  ]

  return (
    <Modal open onClose={onClose} title="Reopen ticket">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); reopen.mutate(form, { onSuccess: onClose }) }}>
        <Textarea label="Why is it being reopened? (required)" required rows={3} value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        <Select label="Assign to" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} options={people} />
        {reopen.isError && <p role="alert" className="text-sm text-red-600">{reopen.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={reopen.isPending || !form.reason.trim() || !form.assignedTo}>Reopen</Button>
        </div>
      </form>
    </Modal>
  )
}
