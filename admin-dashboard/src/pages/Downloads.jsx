import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Button from '../components/ui/Button.jsx'
import { Select } from '../components/ui/Input.jsx'
import { REPORTS, FORMATS } from '../config/reports.js'
import { getDownloads, createExport, downloadExport } from '../services/endpoints.js'
import { dateTime } from '../utils/format.js'

export default function Downloads() {
  const qc = useQueryClient()
  const [form, setForm] = useState({ report: REPORTS[0].value, format: 'CSV' })
  const [error, setError] = useState('')

  const { data, isLoading } = useQuery({ queryKey: ['downloads'], queryFn: getDownloads })

  const exportMut = useMutation({
    mutationFn: async (values) => {
      const entry = await createExport(values)
      await downloadExport(entry)
    },
    onSuccess: () => setError(''),
    onError: (e) => setError(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: ['downloads'] }),
  })

  const download = async (row) => {
    try { setError(''); await downloadExport(row) } catch (e) { setError(e.message) }
  }

  const columns = [
    { key: 'name', label: 'Report', sortable: true },
    { key: 'format', label: 'Format', sortable: true },
    { key: 'date', label: 'Exported', sortable: true, render: (r) => dateTime(r.date) },
    { key: 'size', label: 'Size' },
    { key: 'action', label: '', render: (r) => <Button variant="secondary" onClick={() => download(r)}>Download</Button> },
  ]

  return (
    <div className="space-y-6">
      <Card title="Export a report">
        <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
          <Select label="Report" options={REPORTS} value={form.report}
            onChange={(e) => setForm({ ...form, report: e.target.value })} />
          <Select label="Format" options={FORMATS} value={form.format}
            onChange={(e) => setForm({ ...form, format: e.target.value })} />
          <Button onClick={() => exportMut.mutate(form)} disabled={exportMut.isPending}>
            {exportMut.isPending ? 'Exporting...' : 'Export'}
          </Button>
        </div>
        {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
      </Card>

      <Card title="Past exports">
        <Table columns={columns} rows={data} loading={isLoading} emptyTitle="No exports yet" />
      </Card>
    </div>
  )
}
