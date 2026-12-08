const variants = {
  primary: 'bg-brand-navy text-on-navy shadow-sm hover:bg-navy-hover',
  secondary: 'bg-card text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-brand-navy',
  danger: 'bg-brand-pink-strong text-white shadow-sm dark:text-night-page hover:brightness-95',
}

export default function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      className={`rounded-full px-5 py-2 text-sm font-semibold transition disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  )
}
