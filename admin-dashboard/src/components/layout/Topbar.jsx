import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { Bell, KeyRound, LogOut, Menu, Search } from 'lucide-react'
import { menu } from '../../config/menu.js'
import { useAuth } from '../../context/AuthContext.jsx'
import ChangePasswordModal from '../ChangePasswordModal.jsx'

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const userMenuRef = useRef(null)

  const title = menu.find((m) => m.path === pathname || (m.path !== '/' && pathname.startsWith(`${m.path}/`)))?.label ?? ''
  const initial = (user?.name || user?.email || '?')[0].toUpperCase()

  // Close the user menu when clicking outside it
  useEffect(() => {
    const onClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 md:px-6">
      <button onClick={onMenuClick} className="text-slate-600 md:hidden" aria-label="Open menu">
        <Menu size={22} />
      </button>

      <h1 className="truncate text-lg font-semibold">{title}</h1>

      <div className="ml-auto flex items-center gap-3">
        <div className="relative hidden sm:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search..."
            className="w-56 rounded-md border border-slate-300 py-1.5 pl-9 pr-3 text-sm"
          />
        </div>

        <button className="text-slate-500 hover:text-slate-900" aria-label="Notifications">
          <Bell size={20} />
        </button>

        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-medium text-white"
            aria-label="User menu"
          >
            {initial}
          </button>
          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-md border border-slate-200 bg-white py-1 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.role} · {user?.email}</p>
              </div>
              <button
                onClick={() => { setUserMenuOpen(false); setPwOpen(true) }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <KeyRound size={16} /> Change password
              </button>
              <button
                onClick={() => logout()}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <LogOut size={16} /> Log out
              </button>
            </div>
          )}
        </div>
      </div>
      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </header>
  )
}
