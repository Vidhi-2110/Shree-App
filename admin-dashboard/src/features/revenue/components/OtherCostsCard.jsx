import { useState } from 'react'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import TableFooter from '@/components/ui/TableFooter'
import { Input, Select } from '@/components/ui/Input'
import { useAddCost, useDeleteCost } from '@/features/revenue/hooks/useRevenueMutations'
import { inr } from '@/features/revenue/components/revenueFormat'

const CATEGORIES = ['people', 'marketing', 'tools', 'other']
const emptyCost = { name: '', category: 'tools', amount: '' }

// Costs that are not AI or AWS, for the month. People who may change Revenue can add and delete them.
export default function OtherCostsCard({ rows, month, canEdit }) {
  const [open, setOpen] = useState(false)
  const [cost, setCost] = useState(emptyCost)
  const [toDelete, setToDelete] = useState(null)
  const add = useAddCost()
  const remove = useDeleteCost()

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'category', label: 'Category', sortable: true },
    { key: 'amount', label: 'Amount', sortable: true, render: (r) => inr(r.amount) },
    { key: 'by', label: 'By' },
    ...(canEdit ? [{ key: 'del', label: '', render: (r) => <Button variant="secondary" onClick={() => setToDelete(r)}>Delete</Button> }] : []),
  ]

  return (
    <Card title="Other costs this month">
      {canEdit && <div className="mb-3"><Button onClick={() => setOpen(true)}>Add a cost</Button></div>}
      <Table columns={columns} rows={rows} searchable={false} emptyTitle="No other costs this month" />
      <TableFooter rows={rows} />

      <Modal open={open} onClose={() => setOpen(false)} title={`Add a cost (${month})`}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add.mutate({ ...cost, month }, { onSuccess: () => { setOpen(false); setCost(emptyCost) } }) }}>
          <Input label="Name" required value={cost.name} onChange={(e) => setCost({ ...cost, name: e.target.value })} />
          <Select label="Category" options={CATEGORIES} value={cost.category} onChange={(e) => setCost({ ...cost, category: e.target.value })} />
          <Input label="Amount (₹)" type="number" min="0.01" step="0.01" required value={cost.amount} onChange={(e) => setCost({ ...cost, amount: e.target.value })} />
          {add.isError && <p role="alert" className="text-sm text-red-600">{add.error.message}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={add.isPending}>Add cost</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
        loading={remove.isPending}
        danger
        title="Delete cost"
        message={`Delete "${toDelete?.name}" (${toDelete ? inr(toDelete.amount) : ''})?`}
        confirmLabel="Delete"
      />
    </Card>
  )
}
