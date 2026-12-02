// Soft pastel pills: a light background with a deeper text colour. (Names are kept; gray is the neutral one.)
const tones = {
  gray: { background: '#eceaf3', color: '#6b6e8a' },
  green: { background: '#d7efe4', color: '#2f8a63' },
  red: { background: '#fbdde5', color: '#c9446a' },
  yellow: { background: '#fbeecb', color: '#a47b17' },
  blue: { background: '#dbe9f7', color: '#3d72aa' },
  purple: { background: '#e5def5', color: '#6b58b0' },
  pink: { background: '#f8dbe7', color: '#c3567f' },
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
  return <span style={tones[t]} className="inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-[11px] font-semibold">{label}</span>
}
