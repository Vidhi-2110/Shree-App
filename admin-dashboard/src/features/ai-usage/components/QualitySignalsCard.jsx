import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { num } from '@/lib/format'

function Signal({ label, children }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className="font-medium">{children}</span>
    </div>
  )
}

// Replies, fallback model used, errors, replies cut at the length cap, and the alarm when p95 is over 4 s.
export default function QualitySignalsCard({ quality }) {
  return (
    <Card title="Quality signals">
      <div className="divide-y divide-slate-100">
        <Signal label="Replies">{num(quality.replies)}</Signal>
        <Signal label="Fallback model used">{quality.fallbackPct}%</Signal>
        <Signal label="Errors">{quality.errorPct}%</Signal>
        <Signal label="Replies cut at the length cap">{quality.cutoffPct}%</Signal>
        <Signal label={`Alarm: p95 over ${quality.alarmThreshold} s`}>
          <Badge tone={quality.alarmOn ? 'red' : 'green'}>{quality.alarmOn ? 'on' : 'off'}</Badge>
        </Signal>
      </div>
    </Card>
  )
}
