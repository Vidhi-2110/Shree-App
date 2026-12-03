import { dateTime } from '@/lib/format'

// Every event in sentences: assigned, moved, commented, closed, reopened, by whom and when. Newest first.
export default function TicketHistory({ history }) {
  return (
    <div>
      <h4 className="mb-1 text-sm font-semibold text-slate-700">Full history</h4>
      <ol className="space-y-1.5 text-sm">
        {[...history].reverse().map((h, i) => (
          <li key={i} className="flex gap-3">
            <span className="w-32 shrink-0 text-xs text-slate-500">{dateTime(h.at)}</span><span>{h.text}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
