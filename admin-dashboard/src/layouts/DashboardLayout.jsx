import { useState } from 'react'
import { Outlet } from 'react-router'
import Sidebar from '../components/layout/Sidebar.jsx'
import Topbar from '../components/layout/Topbar.jsx'
import ChangePasswordModal from '../components/ChangePasswordModal.jsx'

// The whole app is one rounded panel floating on the page: coloured sidebar on the left, header and content on the right.
export default function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false) // mobile drawer
  const [collapsed, setCollapsed] = useState(false) // desktop: hide the sidebar
  const [pwOpen, setPwOpen] = useState(false) // the change-password dialog (opened from the sidebar or the user menu)

  // The menu button opens the drawer on a phone and hides or shows the sidebar on a desktop.
  const toggleMenu = () => (window.matchMedia('(min-width: 768px)').matches ? setCollapsed((c) => !c) : setDrawerOpen(true))

  return (
    <div className="min-h-screen md:p-2">
      <div className="flex h-screen overflow-hidden bg-surface text-slate-800 md:h-[calc(100vh-1rem)] md:rounded-[28px] md:shadow-[0_10px_40px_rgba(90,70,150,0.18)]">
        <Sidebar open={drawerOpen} collapsed={collapsed} onClose={() => setDrawerOpen(false)} onChangePassword={() => setPwOpen(true)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenuClick={toggleMenu} onChangePassword={() => setPwOpen(true)} />
          <main className="flex-1 overflow-y-auto px-4 pb-6 pt-2 md:px-8">
            <Outlet />
          </main>
        </div>
      </div>
      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </div>
  )
}
