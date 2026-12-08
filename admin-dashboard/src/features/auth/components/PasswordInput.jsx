import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export const authField =
  'w-full rounded-lg bg-slate-100/80 px-4 py-3 text-sm text-slate-800 outline-none ring-1 ring-transparent dark:ring-control dark:focus:ring-indigo-300 placeholder:text-slate-400 focus:bg-card focus:ring-indigo-300'

export default function PasswordInput({ value, onChange, placeholder, autoComplete, minLength }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'} required placeholder={placeholder} autoComplete={autoComplete} minLength={minLength}
        value={value} onChange={onChange} className={`${authField} pr-11`}
      />
      <button
        type="button" onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}
