// Shared option lists for the app. Values are the server's codes; labels are what the screens show.

// Reported messages: why a user reported it, and where the ticket is.
export const REPORT_REASONS = [
  { value: 'inappropriate_sexual', label: 'Sexual or inappropriate' }, { value: 'harmful_unsafe', label: 'Harmful or unsafe' },
  { value: 'hateful', label: 'Hateful' }, { value: 'wrong_information', label: 'Wrong information' }, { value: 'other', label: 'Other' },
]
export const REPORT_STATUSES = [
  { value: 'new', label: 'New' }, { value: 'assigned', label: 'Assigned' }, { value: 'in_progress', label: 'In progress' },
  { value: 'fixed', label: 'Fixed' }, { value: 'wont_fix', label: "Won't fix" },
]
export const REPORT_CLOSED = ['fixed', 'wont_fix']
const labelOf = (list) => (value) => list.find((o) => o.value === value)?.label ?? value
export const reportReason = labelOf(REPORT_REASONS)
export const reportStatus = labelOf(REPORT_STATUSES)
