import { useState } from 'react'
import Button from '@/components/ui/Button'
import { Select, Textarea } from '@/components/ui/Input'
import { REPORT_CLOSED, REPORT_STATUSES } from '@/config/constants'
import { useUpdateTicket } from '@/features/reported-messages/hooks/useTicketMutations'

// Assign, move it along, comment. Only owners and admins choose who a ticket is assigned to (or unassign it); a developer
// works the tickets assigned to them. Fixed or Won't fix needs a comment: it becomes the resolution.
// onSaved(message): the server's sentence (who was emailed).
export default function WorkOnIt({ ticket, assignees, canAssign, onSaved }) {
  const [assignedTo, setAssignedTo] = useState(ticket.assignedToId ?? '')
  const [status, setStatus] = useState(ticket.status)
  const [comment, setComment] = useState('')
  const save = useUpdateTicket(ticket.id)
  const closing = REPORT_CLOSED.includes(status)
  const people = [
    { value: '', label: '— nobody —' },
    ...(ticket.assignedToId && !assignees.some((m) => m.id === ticket.assignedToId) ? [{ value: ticket.assignedToId, label: ticket.assignedTo ?? 'someone removed' }] : []),
    ...assignees.map((m) => ({ value: m.id, label: `${m.name} (${m.role})` })),
  ]
  const reassigning = canAssign && assignedTo !== (ticket.assignedToId ?? '')
  const changed = reassigning || status !== ticket.status || comment.trim()

  const submit = (e) => {
    e.preventDefault()
    save.mutate({
      ...(reassigning && { assignedTo: assignedTo || null }),
      ...(status !== ticket.status && { status }), // assigning a New ticket moves it to Assigned by itself
      comment,
    }, { onSuccess: (r) => onSaved(r.message) })
  }

  return (
    <form className="space-y-3 rounded-lg border border-slate-200 p-3" onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Select label="Assigned to" value={assignedTo} disabled={!canAssign} onChange={(e) => setAssignedTo(e.target.value)} options={people} />
          {!canAssign && <p className="mt-1 text-xs text-slate-500">Only owners and admins can change who it is assigned to.</p>}
        </div>
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}
          options={REPORT_STATUSES.filter((s) => s.value !== 'new' || ticket.status === 'new' || canAssign)} />
      </div>
      <p className="text-xs text-slate-500">
        Assigning emails them a link (never the message). Fixed or Won&apos;t fix needs a comment saying what was done; it becomes the
        resolution and emails whoever assigned it.
      </p>
      <Textarea label="Comment (team only): what you did, found or need" rows={3} maxLength={1000} value={comment} required={closing}
        onChange={(e) => setComment(e.target.value)} />
      {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
      <Button type="submit" disabled={save.isPending || !changed}>Save</Button>
    </form>
  )
}
