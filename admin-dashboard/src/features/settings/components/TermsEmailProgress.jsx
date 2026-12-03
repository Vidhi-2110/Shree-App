import { num } from '@/lib/format'

// How far "What's changed" has been emailed (1,500 a day).
export default function TermsEmailProgress({ job }) {
  return (
    <div className="mt-4 rounded-lg border border-slate-200 p-3 text-sm">
      <p className="font-medium">Emailing &quot;What&apos;s changed&quot; for version {job.version}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-indigo-500" style={{ width: `${(job.sent / job.total) * 100}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {num(job.sent)} of {num(job.total)} sent · 1,500 a day
        {job.sent < job.total ? ` · about ${Math.ceil((job.total - job.sent) / 1500)} more day${job.total - job.sent > 1500 ? 's' : ''}` : ' · done'}
      </p>
    </div>
  )
}
