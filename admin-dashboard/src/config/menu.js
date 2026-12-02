// Single source of truth for modules. The sidebar and the routes both read this list.
// To add a module: create the page, then add one entry here.
// screen (optional): the permission key (config/permissions.js); the item needs at least 'view' on it.
// owner (optional): owners only. Omit both for everyone.
import {
  LayoutDashboard, Bot, IndianRupee, UserRound, Cloud, Tag, Flag,
  Settings as SettingsIcon, Users, Download, ScrollText,
} from 'lucide-react'

import Dashboard from '../pages/Dashboard.jsx'
import AIUsage from '../pages/AIUsage.jsx'
import RevenueProfit from '../pages/RevenueProfit.jsx'
import UsersPage from '../pages/Users.jsx'
import UserDetail from '../pages/UserDetail.jsx'
import AWSCost from '../pages/AWSCost.jsx'
import PlansPasses from '../pages/PlansPasses.jsx'
import ReportedMessages from '../pages/ReportedMessages.jsx'
import Settings from '../pages/Settings.jsx'
import Team from '../pages/Team.jsx'
import Downloads from '../pages/Downloads.jsx'
import AuditLog from '../pages/AuditLog.jsx'

export const menu = [
  { label: 'Dashboard',         path: '/',                  icon: LayoutDashboard, component: Dashboard, screen: 'dashboard' },
  { label: 'AI Usage',          path: '/ai-usage',          icon: Bot,             component: AIUsage, screen: 'ai-usage' },
  { label: 'Revenue & Profit',  path: '/revenue',           icon: IndianRupee,     component: RevenueProfit, screen: 'revenue' },
  { label: 'Users',             path: '/users',             icon: UserRound,       component: UsersPage, screen: 'users', detail: { path: ':id', label: 'User details', component: UserDetail } },
  { label: 'AWS Cost',          path: '/aws-cost',          icon: Cloud,           component: AWSCost, screen: 'revenue' },
  { label: 'Plans & Passes',    path: '/plans',             icon: Tag,             component: PlansPasses, screen: 'plans' },
  { label: 'Reported Messages', path: '/reported-messages', icon: Flag,            component: ReportedMessages, screen: 'reports' },
  { label: 'Settings',          path: '/settings',          icon: SettingsIcon,    component: Settings, screen: 'settings' },
  { label: 'Team',              path: '/team',              icon: Users,           component: Team, owner: true },
  { label: 'Downloads',         path: '/downloads',         icon: Download,        component: Downloads, screen: 'downloads' },
  { label: 'Audit Log',         path: '/audit-log',         icon: ScrollText,      component: AuditLog, screen: 'audit' },
]
