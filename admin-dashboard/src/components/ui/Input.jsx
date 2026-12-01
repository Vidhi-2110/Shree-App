const base = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm'

export function Input({ label, className = '', ...props }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      {label && <span className="text-sm font-medium text-slate-700">{label}</span>}
      <input className={base} {...props} />
    </label>
  )
}

export function Textarea({ label, hint, className = '', ...props }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      {label && <span className="text-sm font-medium text-slate-700">{label}</span>}
      <textarea className={base} {...props} />
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

// options: ['A', 'B'] or [{ value, label }]
export function Select({ label, options, className = '', ...props }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      {label && <span className="text-sm font-medium text-slate-700">{label}</span>}
      <select className={`${base} bg-white`} {...props}>
        {options.map((o) => {
          const { value, label: text } = typeof o === 'string' ? { value: o, label: o } : o
          return <option key={value} value={value}>{text}</option>
        })}
      </select>
    </label>
  )
}
