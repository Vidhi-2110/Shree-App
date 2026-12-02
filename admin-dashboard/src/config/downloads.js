// The CSV reports on the Downloads page. access: { screen } needs at least view on that screen, { owner: true } is owners only.
// The backend must check access too, and write an audit entry for every download (20 an hour per person).
export const DOWNLOAD_LIMIT = 20
export const DOWNLOAD_REPORTS = [
  { id: 'signups', name: 'Signups and activity per day', access: {} },
  { id: 'users', name: 'Users who signed up (masked emails)', access: {} },
  { id: 'retention', name: 'Weekly retention', access: {} },
  { id: 'quality', name: 'Reply quality per day', access: {} },
  { id: 'ai-cost', name: 'AI cost per day, purpose and model', access: {} },
  { id: 'payments', name: 'Payments: GST, fees and net per order', access: { screen: 'revenue' } },
  { id: 'profit', name: 'Profit and loss per month', access: { screen: 'revenue' } },
  { id: 'reports', name: 'Reported messages (no text)', access: { screen: 'reports' } },
  { id: 'deletions', name: 'Deletion and data requests (DPDP)', access: { owner: true } },
  { id: 'consents', name: 'Consents accepted', access: { owner: true } },
  { id: 'audit', name: 'Admin audit log', access: { owner: true } },
]
