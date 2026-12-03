// Under a table: how many rows. children (optional): a note shown instead of the row count. Files come only from the
// Downloads page, which the server checks, limits to 20 an hour and writes to the audit log (ADR-0042).
export default function TableFooter({ rows, children }) {
  return (
    <p className="mt-3 text-xs text-slate-500">
      {children ?? `${rows.length} row${rows.length === 1 ? '' : 's'} · click a heading to sort`}
    </p>
  )
}
