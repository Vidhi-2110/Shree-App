// A white card with rounded corners and a soft lilac shadow. subtitle: the small grey line under the title.
export default function Card({ title, subtitle, children, className = '' }) {
  return (
    <div className={`rounded-3xl bg-white p-6 shadow-card ${className}`}>
      {title && (
        <div className="mb-4">
          <h3 className="text-[15px] font-bold text-brand-navy">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  )
}
