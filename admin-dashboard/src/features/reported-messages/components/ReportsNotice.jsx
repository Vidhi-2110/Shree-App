import { useAuth } from '@/context/AuthContext'

// How tickets work, and (for a developer) that only their own tickets are shown.
export default function ReportsNotice() {
  const { user } = useAuth()
  return (
    <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
      Each report is a ticket: assign it to a developer, who moves it to In progress and closes it as Fixed or Won&apos;t fix with a note.
      Who reported it is never shown.
      {String(user?.role).toLowerCase() === 'developer' && ' You see the tickets assigned to you.'}
    </div>
  )
}
