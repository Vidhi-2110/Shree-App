import { useState } from 'react'
import Button from '@/components/ui/Button'
import { Select, Textarea } from '@/components/ui/Input'
import { REPORT_CLOSED, REPORT_STATUSES } from '@/config/constants'
import { useUpdateTicket } from '@/features/reported-messages/hooks/useTicketMutations'

// Assign, move it along, comment. Only owners and admins choose who a ticket is assigned to.
// Fixed or Won't fix needs a comment: it becomes the resolution.
export default function WorkOnIt({ ticket, assignees, canAssign }) {
  const [assignedTo, setAssignedTo] = useState(ticket.assignedTo ?? '')
  const [status, setStatus] = useState(ticket.status)
  const [comment, setComment] = useState('')
  const save = useUpdateTicket(ticket.id)
  const closing = REPORT_CLOSED.includes(status)
  const people = [
    { value: '', label: '— nobody —' },
    ...(ticket.assignedTo && !assignees.some((m) => m.name === ticket.assignedTo) ? [{ value: ticket.assignedTo, label: ticket.assignedTo }] : []),
    ...assignees.map((m) => ({ value: m.name, label: `${m.name} (${m.role})` })),
  ]

  const submit = (e) => {
    e.preventDefault()
    save.mutate({
      assignedTo: assignedTo || undefined,
      status: status === ticket.status ? undefined : status, // assigning a New ticket moves it to Assigned by itself
      comment,
    })
  }

  return (
    <form className="space-y-3 rounded-lg border border-slate-200 p-3" onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Select label="Assigned to" value={assignedTo} disabled={!canAssign} onChange={(e) => setAssignedTo(e.target.value)} options={people} />
          {!canAssign && <p className="mt-1 text-xs text-slate-500">Only owners and admins can change who it is assigned to.</p>}
        </div>
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}
          options={REPORT_STATUSES.filter((s) => s !== 'New' || ticket.status === 'New')} />
      </div>
      <p className="text-xs text-slate-500">
        Assigning emails them a link (never the message). Fixed or Won&apos;t fix needs a comment saying what was done; it becomes the
        resolution and emails whoever assigned it.
      </p>
      <Textarea label="Comment (team only): what you did, found or need" rows={3} value={comment} required={closing}
        onChange={(e) => setComment(e.target.value)} />
      {save.isError && <p role="alert" className="text-sm text-red-600">{save.error.message}</p>}
      <Button type="submit" disabled={save.isPending}>Save</Button>
    </form>
  )
}
