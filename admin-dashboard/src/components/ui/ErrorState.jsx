import { TriangleAlert } from 'lucide-react'
import Button from '@/components/ui/Button'

// Shown when a page could not load its data. onRetry (optional) adds a "Try again" button.
export default function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 p-10 text-center">
      <TriangleAlert size={32} className="text-brand-pink-strong" />
      <p className="font-medium text-slate-700">{title}</p>
      {message && <p className="text-sm text-slate-500">{message}</p>}
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  )
}
