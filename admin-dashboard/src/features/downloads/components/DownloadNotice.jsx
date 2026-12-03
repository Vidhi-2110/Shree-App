// The rules of downloading, and how many are left this hour.
export default function DownloadNotice({ limit, left }) {
  return (
    <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
      CSV files (open in Excel). No chat text or full emails. Every download is in the audit log; {limit} an hour ({left} left).
    </div>
  )
}
