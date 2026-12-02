import { SCREENS, presetFor } from '../config/permissions.js'

// 'none' | 'view' | 'change' for one screen. Owners may do everything; the backend must check all of this too.
export function levelOf(user, screen) {
  if (!user) return 'none'
  const s = SCREENS.find((x) => x.key === screen)
  if (String(user.role).toLowerCase() === 'owner') return s?.change ? 'change' : 'view'
  const level = (user.permissions ?? presetFor(user.role))[screen] ?? 'none'
  return level === 'change' && !s?.change ? 'view' : level
}
export const canChange = (user, screen) => levelOf(user, screen) === 'change'
export const isOwner = (user) => String(user?.role).toLowerCase() === 'owner'

// A menu item may name a `screen` (needs at least view) or be `owner: true`. Otherwise it is open to everyone.
export function canAccess(user, item) {
  if (item.owner) return isOwner(user)
  if (item.screen) return levelOf(user, item.screen) !== 'none'
  return true
}

// Who may choose the person a ticket is assigned to: owners and admins. (Developers work on tickets but can't assign them.)
export const canAssign = (user) => ['owner', 'admin'].includes(String(user?.role).toLowerCase())
