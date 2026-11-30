// Single source of truth for modules. The sidebar and the routes both read this list.
// To add a module: create the page, then add one entry here.
// roles (optional): only these roles see the item and can open the route. Omit it for everyone.
import {
  LayoutDashboard, Bot, IndianRupee, Cpu, Flag, Tag,
  Settings as SettingsIcon, Users, Download, ScrollText,
} from 'lucide-react'

import Dashboard from '../pages/Dashboard.jsx'
import AIUsage from '../pages/AIUsage.jsx'
import RevenueProfit from '../pages/RevenueProfit.jsx'
import AICost from '../pages/AICost.jsx'
import ReportedMessages from '../pages/ReportedMessages.jsx'
import PlansPricing from '../pages/PlansPricing.jsx'
import Settings from '../pages/Settings.jsx'
import Team from '../pages/Team.jsx'
import Downloads from '../pages/Downloads.jsx'
import AuditLog from '../pages/AuditLog.jsx'

export const menu = [
  { label: 'Dashboard',         path: '/',                  icon: LayoutDashboard, component: Dashboard },
  { label: 'AI Usage',          path: '/ai-usage',          icon: Bot,             component: AIUsage },
  { label: 'Revenue & Profit',  path: '/revenue',           icon: IndianRupee,     component: RevenueProfit },
  { label: 'AI Cost',           path: '/ai-cost',           icon: Cpu,             component: AICost },
  { label: 'Reported Messages', path: '/reported-messages', icon: Flag,            component: ReportedMessages },
  { label: 'Plans & Pricing',   path: '/plans',             icon: Tag,             component: PlansPricing },
  { label: 'Settings',          path: '/settings',          icon: SettingsIcon,    component: Settings,        roles: ['admin'] },
  { label: 'Team',              path: '/team',              icon: Users,           component: Team,            roles: ['admin'] },
  { label: 'Downloads',         path: '/downloads',         icon: Download,        component: Downloads },
  { label: 'Audit Log',         path: '/audit-log',         icon: ScrollText,      component: AuditLog,        roles: ['admin'] },
]
