import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Button from '@/components/ui/Button'

// One row per report you may download, with a Download button and the result of the last try.
export default function ReportsList({ reports, message, pendingId, disabled, onDownload }) {
  const columns = [
    { key: 'name', label: 'Report', sortable: true },
    {
      key: 'action', label: '',
      render: (r) => (
        <div className="flex items-center justify-end gap-3">
          {message?.id === r.id && <span role={message.ok ? 'status' : 'alert'} className={`text-xs ${message.ok ? 'text-green-600' : 'text-red-600'}`}>{message.text}</span>}
          <Button variant="secondary" disabled={disabled} onClick={() => onDownload(r.id)}>
            {pendingId === r.id ? 'Preparing…' : 'Download'}
          </Button>
        </div>
      ),
    },
  ]
  return (
    <Card>
      <Table columns={columns} rows={reports} searchable={false} pageSize={50} emptyTitle="No reports for you" />
      <p className="mt-3 text-xs text-slate-500">{reports.length} rows · click a heading to sort</p>
    </Card>
  )
}
