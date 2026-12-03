// Warnings, such as sales through Google's choice screen not reported to Google within 12 hours (red) or a missing rate (yellow).
export default function RevenueAlerts({ alerts }) {
  return alerts.map((a) => (
    <div key={a.id} role="alert" className={`rounded-lg border px-4 py-3 text-sm ${a.id === 'google' ? 'border-red-200 bg-red-50 text-red-800' : 'border-yellow-200 bg-yellow-50 text-yellow-800'}`}>
      {a.text}
    </div>
  ))
}
