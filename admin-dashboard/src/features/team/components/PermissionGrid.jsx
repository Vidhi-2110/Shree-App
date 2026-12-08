import { SCREENS } from '@/config/permissions'

// The grid of screens × none / view / change. Screens that cannot be changed have no change option.
export default function PermissionGrid({ value, onChange, disabled }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs uppercase text-slate-500">
          <th className="py-1 font-medium">Screen</th><th className="py-1 font-medium">None</th>
          <th className="py-1 font-medium">View</th><th className="py-1 font-medium">Change</th>
        </tr>
      </thead>
      <tbody>
        {SCREENS.map((s) => (
          <tr key={s.key} className="border-t border-slate-100">
            <td className="py-1.5">{s.label}</td>
            {['none', 'view', 'change'].map((lvl) => (
              <td key={lvl} className="py-1.5">
                {lvl === 'change' && !s.change ? <span className="text-slate-300 dark:text-night-empty">—</span> : (
                  <label className="flex items-center gap-1.5">
                    <input type="radio" name={`perm-${s.key}`} disabled={disabled} checked={value[s.key] === lvl}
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
