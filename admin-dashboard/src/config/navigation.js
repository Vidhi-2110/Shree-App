// Single source of truth for the sidebar, the routes and the breadcrumb. Order here is the sidebar order.
// To add a module: build its feature folder, export its page from the feature's index.js, add one entry here.
// screen (optional): the permission key (config/permissions.js); the item needs at least 'view' on it.
// owner (optional): owners only. Omit both for everyone.
// detail (optional): a page under the same path, e.g. /users/:id. A detail can hold its own detail
// (e.g. { path: 'edit', label: 'Edit', component }) for /users/:id/edit; each one is a breadcrumb step.
import {
  LayoutDashboard, Bot, IndianRupee, UserRound, Cloud, Tag, Flag,
  Settings as SettingsIcon, Users, Download, ScrollText,
} from 'lucide-react'
import { DashboardPage } from '@/features/dashboard'
import { AiUsagePage } from '@/features/ai-usage'
import { RevenuePage } from '@/features/revenue'
import { UsersPage, UserDetailPage } from '@/features/users'
import { AwsCostPage } from '@/features/aws-cost'
import { PlansPage } from '@/features/plans'
import { ReportedMessagesPage } from '@/features/reported-messages'
import { SettingsPage } from '@/features/settings'
import { TeamPage } from '@/features/team'
import { DownloadsPage } from '@/features/downloads'
import { AuditLogPage } from '@/features/audit-log'

export const navigation = [
  { label: 'Dashboard',         path: '/',                  icon: LayoutDashboard, component: DashboardPage, screen: 'dashboard' },
  { label: 'AI Usage',          path: '/ai-usage',          icon: Bot,             component: AiUsagePage, screen: 'ai_usage' },
  { label: 'Revenue & Profit',  path: '/revenue',           icon: IndianRupee,     component: RevenuePage, screen: 'revenue' },
  { label: 'Users',             path: '/users',             icon: UserRound,       component: UsersPage, screen: 'users', detail: { path: ':id', label: 'User details', component: UserDetailPage } },
  { label: 'AWS Cost',          path: '/aws-cost',          icon: Cloud,           component: AwsCostPage, screen: 'revenue' },
  { label: 'Plans & Passes',    path: '/plans',             icon: Tag,             component: PlansPage, screen: 'plans' },
  { label: 'Reported Messages', path: '/reported-messages', icon: Flag,            component: ReportedMessagesPage, screen: 'reports', param: ':id?' },
  { label: 'Settings',          path: '/settings',          icon: SettingsIcon,    component: SettingsPage, screen: 'settings' },
  { label: 'Team',              path: '/team',              icon: Users,           component: TeamPage, owner: true },
  { label: 'Downloads',         path: '/downloads',         icon: Download,        component: DownloadsPage, screen: 'downloads' },
  { label: 'Audit Log',         path: '/audit-log',         icon: ScrollText,      component: AuditLogPage, screen: 'audit' },
]
