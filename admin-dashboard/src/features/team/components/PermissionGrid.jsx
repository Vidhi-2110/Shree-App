import { SCREENS, presetFor } from '@/config/permissions'

// Shown only for owners: they manage the team, and nobody else can be given it (the server keeps it for owners).
const TEAM = { key: 'team', label: 'Team', change: true }

// The grid of screens × none / view / change. Screens that cannot be changed have no change option.
// For an owner it shows everything, Team included, greyed out: owners may do everything.
export default function PermissionGrid({ value, onChange, owner }) {
  const rows = owner ? [...SCREENS, TEAM] : SCREENS
  const levels = owner ? { ...presetFor('owner'), team: 'change' } : value
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs uppercase text-slate-500">
          <th className="py-1 font-medium">Screen</th><th className="py-1 font-medium">None</th>
          <th className="py-1 font-medium">View</th><th className="py-1 font-medium">Change</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <tr key={s.key} className="border-t border-slate-100">
            <td className="py-1.5">{s.label}</td>
            {['none', 'view', 'change'].map((lvl) => (
              <td key={lvl} className="py-1.5">
                {lvl === 'change' && !s.change ? <span className="text-slate-300">—</span> : (
                  <label className="flex items-center gap-1.5">
                    <input type="radio" name={`perm-${s.key}`} disabled={owner} checked={levels[s.key] === lvl}
                      onChange={() => onChange({ ...value, [s.key]: lvl })} aria-label={`${s.label}: ${lvl}`} />
                    {lvl === 'change' ? 'view + change' : lvl}
                  </label>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
