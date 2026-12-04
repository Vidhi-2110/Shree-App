import { useState } from 'react'
import { Outlet } from 'react-router'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'
import { ChangePasswordDialog, ProfileDialog } from '@/features/auth'
import { FiltersProvider } from '@/context/FiltersContext'

// One container that fills the browser window: the sidebar on the left, the header and the page on the right.
// Only the page area scrolls, so nothing inside is ever cut off.
export default function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false) // mobile drawer
  const [collapsed, setCollapsed] = useState(false) // desktop: hide the sidebar
  const [profileOpen, setProfileOpen] = useState(false) // your profile dialog (opened from the user menu)
  const [pwOpen, setPwOpen] = useState(false) // the change-password dialog (opened from the sidebar or the user menu)

  // The menu button opens the drawer on a phone and hides or shows the sidebar on a desktop.
  const toggleMenu = () => (window.matchMedia('(min-width: 768px)').matches ? setCollapsed((c) => !c) : setDrawerOpen(true))

  // FiltersProvider: the market and dates you chose stay while you move between screens (until you sign out).
  return (
    <FiltersProvider>
    <div className="flex h-screen bg-surface text-slate-800">
      <Sidebar open={drawerOpen} collapsed={collapsed} onClose={() => setDrawerOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={toggleMenu} onChangePassword={() => setPwOpen(true)} onProfile={() => setProfileOpen(true)} />
        <main className="flex-1 overflow-y-auto px-4 pb-6 pt-2 md:px-8">
          <Outlet />
        </main>
      </div>
      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </div>
    </FiltersProvider>
  )
}
