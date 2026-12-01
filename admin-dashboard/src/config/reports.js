// Shared option lists for the app.

// Reports that can be exported from the Downloads page.
export const REPORTS = [
  { value: 'ai-usage', label: 'AI Usage' },
  { value: 'aws-cost', label: 'AWS Cost' },
  { value: 'revenue', label: 'Revenue & Profit' },
  { value: 'reports', label: 'Reported Messages' },
]
export const FORMATS = ['CSV', 'PDF']

export const ROLES = ['Admin', 'Moderator', 'Support']

export const USER_STATUSES = ['Active', 'Suspended', 'Deleted']
export const PLAN_NAMES = ['Free', 'Plus', 'Pro']

export const REPORT_REASONS = ['Wrong', 'Offensive', 'Unsafe', 'Safety/Urgent']
export const REPORT_STATUSES = ['Open', 'Reviewed', 'Resolved']

export const AUDIT_ACTIONS = [
  'Login', 'Open conversation', 'Review', 'Resolve', 'Suspend', 'Reactivate', 'Refund', 'Delete', 'Update', 'Invite', 'Remove', 'Export',
]
