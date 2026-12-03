import StatCard from '@/components/ui/StatCard'

// Cost today, this month, in these dates, per message, cache hit rate and first reply time.
export default function UsageTiles({ kpis }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => <StatCard key={k.title} {...k} />)}
    </div>
  )
}
