// Shree's one reported message, or the user's note.
export default function Quote({ title, text }) {
  return (
    <div>
      <h4 className="mb-1 text-sm font-semibold text-slate-700">{title}</h4>
      <p className="rounded-md border-l-4 border-indigo-400 bg-slate-50 px-3 py-2 text-sm">{text || <span className="text-slate-400">(nothing written)</span>}</p>
    </div>
  )
}
