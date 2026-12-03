import { num } from '@/lib/format'

// How far the email about this version has gone (1,500 a day): sent, refused by the mailbox, and test addresses skipped.
export default function TermsEmailProgress({ version, notice: n }) {
  const handled = n.sent + n.failed + n.skipped
  const left = Math.max(0, n.total - handled)
  return (
    <div className="mt-4 rounded-lg border border-slate-200 p-3 text-sm">
      <p className="font-medium">Emailing what changed in version {version}</p>
      <p className="mt-1 text-xs text-slate-500">&quot;{n.summary}&quot;</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-indigo-500" style={{ width: `${n.total ? (handled / n.total) * 100 : 100}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {num(n.sent)} of {num(n.total)} sent
        {n.failed > 0 && ` · ${num(n.failed)} refused`}
        {n.skipped > 0 && ` · ${num(n.skipped)} test addresses skipped`}
        {n.done ? ' · done' : ` · 1,500 a day · about ${Math.max(1, Math.ceil(left / 1500))} more day${left > 1500 ? 's' : ''}`}
      </p>
    </div>
  )
}
