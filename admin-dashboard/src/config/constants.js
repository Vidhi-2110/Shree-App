// Shared option lists for the app.



export const USER_STATUSES = ['Active', 'Suspended', 'Deleted']
export const PLAN_NAMES = ['Free', '1 hour', '1 day', '1 week', '1 month']
export const REPLY_MODELS = ['Gemini 3.5 Flash Lite', 'Gemini 3.5 Flash', 'Gemini 3.5 Pro']

export const REPORT_REASONS = ['wrong information', 'offensive', 'unsafe', 'safety/urgent', 'other']
export const REPORT_STATUSES = ['New', 'Assigned', 'In progress', 'Fixed', "Won't fix"]
export const REPORT_OPEN = ['New', 'Assigned', 'In progress']
export const REPORT_CLOSED = ['Fixed', "Won't fix"]

// Downloads page: access: { screen } needs at least view on that screen, { owner: true } is owners only.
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
