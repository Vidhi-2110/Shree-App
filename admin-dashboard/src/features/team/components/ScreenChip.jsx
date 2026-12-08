import { roleColor, screenColor } from '@/config/permissions'

// A label as a soft pill in one colour (the `chip` utility in index.css). It looks like a button but is only a label:
// no pointer, no hover. color: a colour from config/permissions.js.
export function Chip({ color, children }) {
  return (
    <span style={{ '--chip': color }}
      className="chip inline-flex cursor-default select-none items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold">
      {children}
    </span>
  )
}

// A screen's name in its own colour. change: adds ✎ (may change).
export default function ScreenChip({ screen, change = false }) {
  return <Chip color={screenColor(screen.key)}>{screen.label}{change && <span aria-label="may change">✎</span>}</Chip>
}

// A role in its own colour: Owner, Admin, Developer, Viewer.
export const RoleChip = ({ role }) => <Chip color={roleColor(role)}>{role[0].toUpperCase() + role.slice(1)}</Chip>
