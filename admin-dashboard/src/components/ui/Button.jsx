const variants = {
  primary: 'bg-brand-navy text-white shadow-sm hover:bg-[#2d3068]',
  secondary: 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-brand-navy',
  danger: 'bg-brand-pink-strong text-white shadow-sm hover:brightness-95',
}

export default function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      className={`rounded-full px-5 py-2 text-sm font-semibold transition disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  )
}
