import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import Loader from '../components/ui/Loader.jsx'
import { Select } from '../components/ui/Input.jsx'
import { REPORT_REASONS, REPORT_STATUSES } from '../config/reports.js'
import { getReportedMessages, getReportDetail, updateMessageStatus } from '../services/endpoints.js'
import { dateOnly } from '../utils/format.js'

// Opening this dialog loads the conversation, which is recorded in the audit log.
function ReportDialog({ report, onClose }) {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['report', report.id],
    queryFn: () => getReportDetail(report.id),
    gcTime: 0,
    refetchOnWindowFocus: false, // each fetch is an audit entry, so do not refetch in the background
  })

  const setStatus = useMutation({
    mutationFn: (status) => updateMessageStatus(report.id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reported-messages'] })
      qc.invalidateQueries({ queryKey: ['audit-log'] })
      onClose()
    },
  })

  const status = data?.status ?? report.status

  return (
    <Modal
      open
      onClose={onClose}
      title={`Report #${report.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          {status === 'Open' && (
            <Button variant="secondary" disabled={setStatus.isPending} onClick={() => setStatus.mutate('Reviewed')}>
              Mark reviewed
            </Button>
          )}
          {status !== 'Resolved' && (
            <Button disabled={setStatus.isPending} onClick={() => setStatus.mutate('Resolved')}>Resolve</Button>
          )}
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">{report.user}</span>
        <Badge status={report.reason} />
        <Badge status={status} />
        <span className="text-slate-500">{dateOnly(report.date)}</span>
      </div>

      {isLoading ? <Loader /> : (
        <ol className="max-h-72 space-y-2 overflow-y-auto">
          {data.conversation.map((m, i) => (
            <li
              key={i}
              className={`rounded-lg px-3 py-2 text-sm ${
                m.flagged ? 'border border-red-300 bg-red-50' : m.role === 'user' ? 'bg-slate-100' : 'bg-indigo-50'
              }`}
            >
              <span className="mb-0.5 block text-xs font-medium text-slate-500">
                {m.role === 'user' ? 'User' : 'Shree'}{m.flagged && ' · flagged reply'}
              </span>
              {m.text}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-xs text-slate-500">Viewing this conversation has been recorded in the audit log.</p>
    </Modal>
  )
}

export default function ReportedMessages() {
  const [selected, setSelected] = useState(null)
  const [filters, setFilters] = useState({ status: '', reason: '' })
  const { data, isLoading } = useQuery({
    queryKey: ['reported-messages', filters],
    queryFn: () => getReportedMessages(filters),
  })

  const columns = [
    { key: 'id', label: '#', sortable: true },
    { key: 'user', label: 'User', sortable: true },
    { key: 'reason', label: 'Reason', sortable: true, render: (r) => <Badge status={r.reason} /> },
    { key: 'date', label: 'Date', sortable: true, render: (r) => dateOnly(r.date) },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge status={r.status} /> },
    { key: 'view', label: '', render: (r) => <Button variant="secondary" onClick={() => setSelected(r)}>View conversation</Button> },
  ]

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid max-w-md gap-3 sm:grid-cols-2">
          <Select label="Status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            options={[{ value: '', label: 'All statuses' }, ...REPORT_STATUSES]} />
          <Select label="Reason" value={filters.reason} onChange={(e) => setFilters({ ...filters, reason: e.target.value })}
            options={[{ value: '', label: 'All reasons' }, ...REPORT_REASONS]} />
        </div>
      </Card>

      <Card><Table columns={columns} rows={data} loading={isLoading} emptyTitle="No reported messages" /></Card>

      {selected && <ReportDialog key={selected.id} report={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
