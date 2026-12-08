// The white card every sign-in step sits in: title, a notice, the fields (children), an error, one button and a footer.
export default function AuthCard({ title, subtitle, notice, error, loading, submitLabel, onSubmit, children, footer }) {
  return (
    <form onSubmit={onSubmit}
      className="w-full max-w-md space-y-5 rounded-2xl border border-white/70 bg-white/70 p-8 shadow-xl shadow-pink-200/40 backdrop-blur-md dark:border-line dark:bg-card dark:shadow-none">
      <div>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-night-heading">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>

      {notice && <p role="status" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">{notice}</p>}
      {children}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      <button type="submit" disabled={loading}
        className="w-full rounded-lg bg-brand-navy py-3 text-sm font-medium text-on-navy shadow-md shadow-pink-300/50 dark:shadow-none transition hover:brightness-105 disabled:opacity-60">
        {loading ? 'Please wait...' : submitLabel}
      </button>
      {footer}
    </form>
  )
}
