// What each team member may use. A role is only a starting point: the permissions are what count.
// Level per screen: 'none' | 'view' | 'change'. Screens with change: false are view-only. The keys are the server's.
export const SCREENS = [
  { key: 'dashboard', label: 'Dashboard', change: false },
  { key: 'ai_usage', label: 'AI usage', change: false },
  { key: 'revenue', label: 'Revenue & profit', change: true }, // AWS cost follows this screen
  { key: 'users', label: 'Users', change: true },
  { key: 'reports', label: 'Reported messages', change: true },
  { key: 'plans', label: 'Plans', change: true },
  { key: 'settings', label: 'Settings', change: true }, // includes the AWS budget
  { key: 'downloads', label: 'Downloads', change: false },
  { key: 'audit', label: 'Audit log', change: false },
]
// The team screen is owners only, so it is not a permission (the server has no 'team' key). The permission list shows
// it, after Settings, only for an owner, as something they may do.
export const OWNER_ONLY_SCREEN = { key: 'team', label: 'Team', change: true, after: 'settings' }
// From the most to the least access. Owners may do everything and manage the team.
export const TEAM_ROLES = ['owner', 'admin', 'developer', 'viewer']

// Every screen with a level ('none' where the map leaves it out): the server sends and takes only view and change.
export const fullLevels = (levels = {}) => Object.fromEntries(SCREENS.map((s) => [s.key, levels[s.key] ?? 'none']))
const ROLE_PRESETS = { // the same presets as the server's
  viewer: fullLevels({ dashboard: 'view', ai_usage: 'view', users: 'view', downloads: 'view' }),
  developer: fullLevels({ dashboard: 'view', ai_usage: 'view', reports: 'change' }),
  admin: fullLevels({
    dashboard: 'view', ai_usage: 'view', revenue: 'change', users: 'change', reports: 'change', plans: 'change',
    settings: 'view', downloads: 'view', audit: 'view',
  }),
  owner: fullLevels(Object.fromEntries(SCREENS.map((s) => [s.key, s.change ? 'change' : 'view']))),
}

export const presetFor = (role) => ({ ...(ROLE_PRESETS[String(role).toLowerCase()] ?? ROLE_PRESETS.viewer) })
