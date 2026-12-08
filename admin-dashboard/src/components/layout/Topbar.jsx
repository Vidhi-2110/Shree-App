import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Bell, ChevronDown, KeyRound, LogOut, Menu, Moon, Settings, Sun, UserRound } from 'lucide-react'
import { navigation as menu } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'
import { canAccess } from '@/lib/permissions'
import Breadcrumb from '@/components/layout/Breadcrumb'
import { useBreadcrumbs } from '@/components/layout/useBreadcrumbs'
import { useDarkMode } from '@/lib/theme'

// The header of the page area: title with the breadcrumb under it on the left; light/dark, bell, settings and your menu on the right.
export default function Topbar({ onMenuClick, onChangePassword, onProfile }) {
  const { user, logout } = useAuth()
  const { trail, title } = useBreadcrumbs()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)
  const [dark, setDark] = useDarkMode()

  const initial = (user?.name || user?.email || '?')[0].toUpperCase()
  const settings = menu.find((m) => m.path === '/settings')

  // Close the user menu when clicking outside it
  useEffect(() => {
    const onClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-3 pt-5 md:px-8 md:pt-7">
      <button onClick={onMenuClick} className="text-slate-500 hover:text-slate-900" aria-label="Toggle menu">
        <Menu size={20} />
      </button>

      <div className="min-w-0">
        <h1 className="truncate text-[24px] font-extrabold leading-tight text-brand-navy">{title}</h1>
        <Breadcrumb trail={trail} />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <button onClick={() => setDark(!dark)} className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-slate-500 shadow-sm hover:text-brand-purple-strong"
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-slate-500 shadow-sm hover:text-brand-purple-strong" aria-label="Notifications">
          <Bell size={16} />
        </button>
        {settings && canAccess(user, settings) && (
          <Link to="/settings" className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-slate-500 shadow-sm hover:text-brand-purple-strong" aria-label="Settings">
            <Settings size={16} />
          </Link>
        )}

        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen((o) => !o)}
            className="flex items-center gap-2 rounded-full bg-brand-navy py-1.5 pl-1.5 pr-3 shadow-sm"
            aria-label="User menu"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-pink to-brand-purple text-xs font-semibold text-white dark:from-data-coral dark:to-data-pink dark:text-night-page">{initial}</span>
            <ChevronDown size={14} className="text-on-navy/80" />
          </button>
          {userMenuOpen && (
            <div className="absolute right-0 z-30 mt-3 w-56 rounded-lg bg-popover py-1 shadow-[0_8px_30px_rgba(34,48,89,0.18)] dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-line">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="text-sm font-medium dark:text-night-heading">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.role} · {user?.email}</p>
              </div>
              <button
                onClick={() => { setUserMenuOpen(false); onProfile() }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <UserRound size={16} /> Profile
              </button>
              <button
                onClick={() => { setUserMenuOpen(false); onChangePassword() }}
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
    </header>
  )
}
