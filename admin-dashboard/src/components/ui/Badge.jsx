const tones = {
  gray: 'bg-slate-100 text-slate-700',
  green: 'bg-green-100 text-green-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  blue: 'bg-blue-100 text-blue-700',
}

// Common status labels -> tone. Add new statuses here.
const statusTones = {
  active: 'green',
  resolved: 'green',
  paid: 'green',
  pending: 'yellow',
  open: 'yellow',
  reviewed: 'blue',
  invited: 'yellow',
  off: 'gray',
  live: 'green',
  queued: 'blue',
  'ended early': 'yellow',
  draft: 'yellow',
  retired: 'gray',
  shown: 'green',
  hidden: 'gray',
  new: 'red',
  assigned: 'blue',
  'in progress': 'yellow',
  fixed: 'green',
  "won't fix": 'gray',
  'wrong information': 'yellow',
  inactive: 'gray',
  deleted: 'gray',
  failed: 'red',
  rejected: 'red',
  suspended: 'red',
  'safety/urgent': 'red',
  unsafe: 'red',
  offensive: 'red',
  wrong: 'yellow',
}

// <Badge status="Active" />  or  <Badge tone="blue">Custom</Badge>
export default function Badge({ status, tone, children }) {
  const label = children ?? status
  const t = tone ?? statusTones[String(status ?? '').toLowerCase()] ?? 'gray'
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tones[t]}`}>{label}</span>
}
