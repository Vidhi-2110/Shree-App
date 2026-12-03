import { ENVS } from '@/features/aws-cost/components/awsFormat'

// The "sample data" note, the over-budget warning, and where the data runs to.
export default function AwsNotices({ data, env }) {
  const { budget } = data
  return (
    <>
      {!data.connected && (
        <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          Sample data: AWS isn&apos;t connected yet. These figures are made up to show the screen; the real ones will come from AWS Cost Explorer once a day.
        </div>
      )}
      {budget.over && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          The forecast (${budget.forecast.toLocaleString('en-IN')}) is {budget.forecastPct}% of the {env} budget, past the {budget.alertPct}% alert level.
        </div>
      )}
      <p className="text-xs text-slate-500">
        {ENVS.find(([v]) => v === env)[1]} · up to {data.dataThrough} (AWS reports a day late)
      </p>
    </>
  )
}
