import StatCard from '@/components/ui/StatCard'

// Paying users, passes sold, bought again, revenue per paying user, margin, net revenue, profit and free to paid.
export default function RevenueTiles({ kpis }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
      {kpis.map((k) => <StatCard key={k.title} {...k} />)}
    </div>
  )
}
