import { words } from '@/lib/adapt'

// Soft pastel pills: a light background with a deeper text colour. (Names are kept; gray is the neutral one.)
// Dark mode (--tone): the data colour as text on itself at 13%, with a 40% edge (the `tint` utility in index.css).
const tones = {
  gray: { '--tint-bg': '#eceaf3', '--tint-fg': '#6b6e8a', '--tone': 'var(--color-night-muted)' },
  green: { '--tint-bg': '#d7efe4', '--tint-fg': '#2f8a63', '--tone': 'var(--color-data-mint)' },
  red: { '--tint-bg': '#fbdde5', '--tint-fg': '#c9446a', '--tone': 'var(--color-data-pink)' },
  yellow: { '--tint-bg': '#fbeecb', '--tint-fg': '#a47b17', '--tone': 'var(--color-data-coral)' },
  blue: { '--tint-bg': '#dbe9f7', '--tint-fg': '#3d72aa', '--tone': 'var(--color-data-sky)' },
  purple: { '--tint-bg': '#e5def5', '--tint-fg': '#6b58b0', '--tone': 'var(--color-data-lavender)' },
  pink: { '--tint-bg': '#f8dbe7', '--tint-fg': '#c3567f', '--tone': 'var(--color-data-pink)' },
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
  'wont fix': 'gray',
  'wrong information': 'yellow',
  'harmful unsafe': 'red',
  'inappropriate sexual': 'red',
  hateful: 'red',
  inactive: 'gray',
  deleted: 'gray',
  disabled: 'gray',
  failed: 'red',
  rejected: 'red',
  suspended: 'red',
}

// <Badge status="active" /> (a server code such as "ended_early" shows as "Ended early")  or  <Badge tone="blue">Custom</Badge>
export default function Badge({ status, tone, children }) {
  const label = children ?? words(String(status ?? ''))
  const t = tone ?? statusTones[String(status ?? '').toLowerCase().replace(/_/g, ' ')] ?? 'gray'
  return <span style={tones[t]} className="tint inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-[11px] font-semibold">{label}</span>
}
