import Button from '@/components/ui/Button'
import { toCsv, saveFile } from '@/lib/file'

// Under a table: how many rows, and an Export CSV button for them. children (optional): a note shown instead of the row count.
export default function ExportFooter({ rows, file, children }) {
  return (
    <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
      <span>{children ?? `${rows.length} row${rows.length === 1 ? '' : 's'} · click a heading to sort`}</span>
      <Button variant="secondary" onClick={() => saveFile(file, toCsv(rows))}>Export CSV</Button>
    </div>
  )
}
