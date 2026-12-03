// What each team member may use. A role is only a starting point: the permissions are what count.
// Level per screen: 'none' | 'view' | 'change'. Screens with change: false are view-only.
export const SCREENS = [
  { key: 'dashboard', label: 'Dashboard', change: false },
  { key: 'ai-usage', label: 'AI usage', change: false },
  { key: 'revenue', label: 'Revenue & profit', change: true }, // AWS cost follows this screen
  { key: 'users', label: 'Users', change: true },
  { key: 'reports', label: 'Reported messages', change: true },
  { key: 'plans', label: 'Plans', change: true },
  { key: 'settings', label: 'Settings', change: true }, // includes the AWS budget
  { key: 'downloads', label: 'Downloads', change: false },
  { key: 'audit', label: 'Audit log', change: false },
]
export const TEAM_ROLES = ['viewer', 'developer', 'admin', 'owner']

const preset = (levels) => Object.fromEntries(SCREENS.map((s) => [s.key, levels[s.key] ?? 'none']))
const ROLE_PRESETS = {
  viewer: preset({ dashboard: 'view', 'ai-usage': 'view', users: 'view', downloads: 'view' }),
  developer: preset({ dashboard: 'view', 'ai-usage': 'view', reports: 'change' }),
  admin: preset({
    dashboard: 'view', 'ai-usage': 'view', revenue: 'change', users: 'change', reports: 'change', plans: 'change',
    settings: 'view', downloads: 'view', audit: 'view',
  }),
  owner: preset(Object.fromEntries(SCREENS.map((s) => [s.key, s.change ? 'change' : 'view']))),
}
const LEGACY = { moderator: 'developer', support: 'viewer' } // older mock sign-ins

export const presetFor = (role) => {
  const r = String(role).toLowerCase()
  return { ...(ROLE_PRESETS[LEGACY[r] ?? r] ?? ROLE_PRESETS.viewer) }
}
