import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import { getReportedMessages, updateMessageStatus } from '../services/endpoints.js'
import { dateOnly } from '../utils/format.js'

export default function ReportedMessages() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState(null)
  const { data, isLoading } = useQuery({ queryKey: ['reported-messages'], queryFn: getReportedMessages })

  const setStatus = useMutation({
    mutationFn: ({ id, status }) => updateMessageStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reported-messages'] })
      setSelected(null)
    },
  })

  const columns = [
    { key: 'user', label: 'User', sortable: true },
    { key: 'reason', label: 'Reason', sortable: true },
    { key: 'model', label: 'Model', sortable: true },
    { key: 'date', label: 'Date', sortable: true, render: (r) => dateOnly(r.date) },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge status={r.status} /> },
    { key: 'view', label: '', render: (r) => <Button variant="secondary" onClick={() => setSelected(r)}>View</Button> },
  ]

  const pending = selected?.status === 'Pending'

  return (
    <>
      <Card><Table columns={columns} rows={data} loading={isLoading} emptyTitle="No reported messages" /></Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Reported message"
        footer={pending ? (
          <>
            <Button variant="secondary" disabled={setStatus.isPending}
              onClick={() => setStatus.mutate({ id: selected.id, status: 'Dismissed' })}>Dismiss</Button>
            <Button disabled={setStatus.isPending}
              onClick={() => setStatus.mutate({ id: selected.id, status: 'Resolved' })}>Resolve</Button>
          </>
        ) : <Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>}
      >
        {selected && (
          <dl className="space-y-2 text-sm">
            <div><dt className="text-slate-500">Reported by</dt><dd>{selected.user}</dd></div>
            <div><dt className="text-slate-500">Reason</dt><dd>{selected.reason}</dd></div>
            <div><dt className="text-slate-500">Model</dt><dd>{selected.model}</dd></div>
            <div><dt className="text-slate-500">Date</dt><dd>{dateOnly(selected.date)}</dd></div>
            <div><dt className="text-slate-500">Status</dt><dd><Badge status={selected.status} /></dd></div>
            <div><dt className="text-slate-500">Message</dt><dd className="rounded-md bg-slate-50 p-3">{selected.message}</dd></div>
          </dl>
        )}
      </Modal>
    </>
  )
}
