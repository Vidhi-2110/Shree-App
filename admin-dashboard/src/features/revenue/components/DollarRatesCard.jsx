import { useState } from 'react'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import ExportFooter from '@/components/ui/ExportFooter'
import { Input } from '@/components/ui/Input'
import { useSetRate } from '@/features/revenue/hooks/useRevenueMutations'

const columns = [
  { key: 'month', label: 'Month', sortable: true },
  { key: 'rate', label: '₹ / $', sortable: true, render: (r) => r.rate.toFixed(4) },
  { key: 'source', label: 'Source' },
  { key: 'by', label: 'By' },
]

// One rate a month with its source. Without it, the rupee figures of dollar amounts stay blank and the screen says so.
export default function DollarRatesCard({ rows, month, canEdit }) {
  const [open, setOpen] = useState(false)
  const [rate, setRate] = useState('')
  const save = useSetRate()

  return (
    <Card title="Dollar-to-rupee rates">
      {canEdit && <div className="mb-3"><Button onClick={() => setOpen(true)}>Set {month}&apos;s rate</Button></div>}
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No rates yet" />
      <ExportFooter rows={rows} file="dollar-rates.csv" />

      <Modal open={open} onClose={() => setOpen(false)} title={`Set ${month}'s rate`}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ month, rate }, { onSuccess: () => { setOpen(false); setRate('') } }) }}>
          <Input label="₹ per $1" type="number" min="1" step="0.0001" required value={rate} onChange={(e) => setRate(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>Save rate</Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
