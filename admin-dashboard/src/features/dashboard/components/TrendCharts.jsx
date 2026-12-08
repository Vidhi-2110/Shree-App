import { MiniBars } from '@/components/charts/mini'
import { metric } from '@/lib/chart'

// The four small charts: one bar per day, each in its metric's colour with the last day highlighted.
export default function TrendCharts({ data }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      <MiniBars title="Daily active users" data={data.charts.dau} color={metric('users', '#c4b8e6')} strong="#8f7bc4" />
      <MiniBars title="Messages per day" data={data.charts.messages} color={metric('messages', '#efc3d4')} strong="#d9789f" />
      <MiniBars title="Sign-ups per day" data={data.charts.signups} color={metric('signups', '#b8dfcd')} strong="#5eb08f" />
      <MiniBars title="AI cost per day ($)" data={data.charts.aiCost} format={(v) => `$${v}`} color={metric('ai-cost', '#bfd8ef')} strong="#6a9ad4" />
    </div>
  )
}
