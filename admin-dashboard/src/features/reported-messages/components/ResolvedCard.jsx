import { useState } from 'react'
import Button from '@/components/ui/Button'
import { dateTime } from '@/lib/format'
import ReopenDialog from '@/features/reported-messages/components/ReopenDialog'

// A closed ticket: what was done, and (owners and admins only) a button to reopen it and choose who gets it.
export default function ResolvedCard({ ticket: t, assignees, canReopen }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm">
      <h4 className="mb-1 font-semibold text-green-800">Resolved · {t.status}</h4>
      <p>{t.resolution}</p>
      <p className="mt-1 text-xs text-slate-500">Closed {dateTime(t.closedAt)} · reopened {t.reopened} time{t.reopened === 1 ? '' : 's'}</p>
      {canReopen ? (
        <div className="mt-3"><Button variant="secondary" onClick={() => setOpen(true)}>Reopen ticket</Button></div>
      ) : (
        <p className="mt-2 text-xs text-slate-500">Only an owner or admin can reopen this ticket.</p>
      )}
      <ReopenDialog open={open} onClose={() => setOpen(false)} ticket={t} assignees={assignees} />
    </div>
  )
}
