export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center gap-2 p-8" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
      <span className="text-sm text-slate-500">{label}</span>
    </div>
  )
}
