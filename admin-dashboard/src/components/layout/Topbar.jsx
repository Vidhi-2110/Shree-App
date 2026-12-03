import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Bell, ChevronDown, ChevronLeft, ChevronRight, Home, KeyRound, LogOut, Menu, Settings, UserRound } from 'lucide-react'
import { navigation as menu } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'
import { canAccess } from '@/lib/permissions'

// Where you are: Home › Users › User details. The page title is the last step.
// A page with a `detail` route in the menu (like /users/:id) gets a third step, labelled detail.label.
function useTrail() {
  const { pathname } = useLocation()
  const trail = [{ label: 'Home', to: '/', home: true }]
  const page = menu.find((m) => m.path === pathname || (m.path !== '/' && pathname.startsWith(`${m.path}/`)))
  if (!page) return { trail, title: '' }
  trail.push({ label: page.label, to: page.path })
  if (page.detail && pathname !== page.path) trail.push({ label: page.detail.label ?? 'Details', to: pathname })
  return { trail, title: trail[trail.length - 1].label }
}

// The header of the page area: title with the breadcrumb under it on the left; bell, settings and your menu on the right.
export default function Topbar({ onMenuClick, onChangePassword, onProfile }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { key } = useLocation()
  const { trail, title } = useTrail()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)

  const initial = (user?.name || user?.email || '?')[0].toUpperCase()
  const settings = menu.find((m) => m.path === '/settings')
  const canGoBack = key !== 'default' // the first page you opened has nothing before it
  const arrow = 'flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm hover:text-brand-purple-strong disabled:opacity-40 disabled:hover:text-slate-500'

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

      <div className="flex min-w-0 items-center gap-3">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => navigate(-1)} disabled={!canGoBack} className={arrow} aria-label="Go back" title="Back"><ChevronLeft size={16} /></button>
          <button type="button" onClick={() => navigate(1)} className={arrow} aria-label="Go forward" title="Forward"><ChevronRight size={16} /></button>
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-[24px] font-extrabold leading-tight text-brand-navy">{title}</h1>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-400">
              {trail.map((step, i) => {
                const last = i === trail.length - 1
                return (
                  <Fragment key={`${i}-${step.to}`}>
                    {i > 0 && <li aria-hidden="true"><ChevronRight size={12} className="text-slate-300" /></li>}
                    <li>
                      {last ? (
                        <span aria-current="page" className="font-medium text-slate-500">{step.label}</span>
                      ) : (
                        <Link to={step.to} className="flex items-center gap-1 hover:text-brand-purple-strong">
                          {step.home && <Home size={12} />}
                          {step.label}
                        </Link>
                      )}
                    </li>
                  </Fragment>
                )
              })}
            </ol>
          </nav>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <button className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm hover:text-brand-purple-strong" aria-label="Notifications">
          <Bell size={16} />
        </button>
        {settings && canAccess(user, settings) && (
          <Link to="/settings" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm hover:text-brand-purple-strong" aria-label="Settings">
            <Settings size={16} />
          </Link>
        )}

        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen((o) => !o)}
            className="flex items-center gap-2 rounded-full bg-brand-navy py-1.5 pl-1.5 pr-3 shadow-sm"
            aria-label="User menu"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-pink to-brand-purple text-xs font-semibold text-white">{initial}</span>
            <ChevronDown size={14} className="text-white/80" />
          </button>
          {userMenuOpen && (
            <div className="absolute right-0 z-30 mt-3 w-56 rounded-lg bg-white py-1 shadow-[0_8px_30px_rgba(34,48,89,0.18)]">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="text-sm font-medium">{user?.name}</p>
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
