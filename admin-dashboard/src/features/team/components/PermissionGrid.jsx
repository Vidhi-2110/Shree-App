import { OWNER_ONLY_SCREEN, SCREENS } from '@/config/permissions'
import ScreenChip from '@/features/team/components/ScreenChip'

// The grid of screens × none / view / change. Screens that cannot be changed have no change option.
// owner: the role is owner; adds the owners-only Team row (always view + change).
export default function PermissionGrid({ value, onChange, disabled, owner = false }) {
  const at = SCREENS.findIndex((s) => s.key === OWNER_ONLY_SCREEN.after) + 1
  const screens = owner ? [...SCREENS.slice(0, at), OWNER_ONLY_SCREEN, ...SCREENS.slice(at)] : SCREENS
  const levelOf = (s) => (s === OWNER_ONLY_SCREEN ? 'change' : value[s.key])
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs uppercase text-slate-500">
          <th className="py-1 font-medium">Screen</th><th className="py-1 font-medium">None</th>
          <th className="py-1 font-medium">View</th><th className="py-1 font-medium">Change</th>
        </tr>
      </thead>
      <tbody>
        {screens.map((s) => (
          <tr key={s.key} className="border-t border-slate-100">
            <td className="py-1.5 pr-2"><ScreenChip screen={s} /></td>
            {['none', 'view', 'change'].map((lvl) => (
              <td key={lvl} className="py-1.5">
                {lvl === 'change' && !s.change ? <span className="text-slate-300 dark:text-night-empty">—</span> : (
                  <label className="flex items-center gap-1.5">
                    <input type="radio" name={`perm-${s.key}`} disabled={disabled} checked={levelOf(s) === lvl}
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
