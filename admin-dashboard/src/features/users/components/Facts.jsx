// A list of label and value rows inside a card.
export default function Facts({ rows }) {
  return (
    <dl className="space-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-4">
          <dt className="shrink-0 text-slate-500" style={{ width: '11rem' }}>{k}</dt>
          <dd className="min-w-0 break-all font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
