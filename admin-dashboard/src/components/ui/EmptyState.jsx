import { Inbox } from 'lucide-react'

export default function EmptyState({ title = 'Nothing here yet', message, action }) {
  return (
    <div className="flex flex-col items-center gap-2 p-10 text-center">
      <Inbox size={32} className="text-slate-300 dark:text-night-empty" />
      <p className="font-medium text-slate-700">{title}</p>
      {message && <p className="text-sm text-slate-500">{message}</p>}
      {action}
    </div>
  )
}
