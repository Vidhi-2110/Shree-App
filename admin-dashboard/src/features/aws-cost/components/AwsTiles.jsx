import StatCard from '@/components/ui/StatCard'

// Month to date, forecast, yesterday, budget used, AWS per active user, AWS + AI per active user.
export default function AwsTiles({ kpis }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {kpis.map((k) => <StatCard key={k.title} {...k} />)}
    </div>
  )
}
