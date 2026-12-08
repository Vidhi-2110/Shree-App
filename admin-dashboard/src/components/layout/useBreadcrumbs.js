import { useLocation } from 'react-router'
import { navigation as menu } from '@/config/navigation'

// Where you are, built from the address and config/navigation.js: Home › Users › User details › Edit.
// The menu item is the second step; each `detail` under it (and each `detail` under that one) adds one more.
// Returns the steps and the page title (the last step's label).
export function useBreadcrumbs() {
  const { pathname } = useLocation()
  const trail = [{ label: 'Home', to: '/', home: true }]
  const page = menu.find((m) => m.path === pathname || (m.path !== '/' && pathname.startsWith(`${m.path}/`)))
  if (!page) return { trail, title: '' }
  trail.push({ label: page.label, to: page.path })

  // The rest of the address, one part per step: /users/42/edit → ['42', 'edit']
  const rest = pathname.slice(page.path.length).split('/').filter(Boolean)
  let node = page
  let to = page.path
  while (node.detail && rest.length) {
    node = node.detail
    const parts = node.path.split('/').filter(Boolean)
    to += `/${rest.splice(0, parts.length).join('/')}`
    trail.push({ label: node.label ?? 'Details', to })
  }
  return { trail, title: trail[trail.length - 1].label }
}
