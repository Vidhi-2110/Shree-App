import Card from '@/components/ui/Card'
import ExportFooter from '@/components/ui/ExportFooter'
import { cell, inr } from '@/features/revenue/components/revenueFormat'

// Buyers paid - GST - fees - refunds = net revenue - AI cost - other costs (- AWS once connected) = profit.
export default function SalesToProfitCard({ rows, note, month }) {
  return (
    <Card title="From sales to profit">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="py-2 pr-4 font-medium" />
              <th className="px-4 py-2 text-right font-medium">India ₹</th>
              <th className="px-4 py-2 text-right font-medium">Overseas $</th>
              <th className="py-2 pl-4 text-right font-medium">Total ₹</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.label} className={r.strong ? 'bg-slate-50 font-semibold' : ''}>
                <td className="py-2 pr-4">{r.label}</td>
                <td className="px-4 py-2 text-right">{cell(r.india)}</td>
                <td className="px-4 py-2 text-right">{cell(r.overseas, 'usd')}</td>
                <td className={`py-2 pl-4 text-right ${r.strong && r.total != null && r.total < 0 ? 'text-red-600' : ''}`}>{inr(r.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* eslint-disable-next-line no-unused-vars */}
      <ExportFooter rows={rows.map(({ strong, ...r }) => r)} file={`sales-to-profit-${month}.csv`}>{note}</ExportFooter>
    </Card>
  )
}
