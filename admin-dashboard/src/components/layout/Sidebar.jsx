import { NavLink } from 'react-router'
import { Sparkles, X } from 'lucide-react'
import { navigation as menu } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'
import { canAccess } from '@/lib/permissions'

export default function Sidebar({ open, collapsed, onClose }) {
  const { user } = useAuth()
  return (
    <>
      {/* Backdrop (mobile only) */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/40 transition-opacity md:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* A drawer on a phone; the soft lilac left side of the panel on a desktop (can be hidden with the menu button).
          The colours are .sidebar in index.css. */}
      <aside
        className={`sidebar fixed inset-y-0 left-0 z-40 flex w-64 flex-col text-sidebar-ink transition-transform dark:text-white duration-200 md:static md:z-auto md:shrink-0 md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'md:hidden' : ''}`}
      >
        <div className="flex h-24 shrink-0 items-center justify-between px-8">
          <span className="flex items-center gap-3 text-2xl font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sidebar-ink/30 text-white dark:bg-white/10"><Sparkles size={17} /></span>
            Shree
          </span>
          <button onClick={onClose} className="text-sidebar-ink dark:text-white/80 md:hidden" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto py-2 pl-4">
          {menu.filter((item) => canAccess(user, item)).map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-4 rounded-l-full py-3.5 pl-5 pr-4 text-[15px] transition-colors ${
                  isActive
                    ? 'bg-white font-semibold text-sidebar-active shadow-sm dark:bg-night-page dark:text-night-heading dark:shadow-none'
                    : 'text-sidebar-ink hover:bg-white/50 dark:text-night-secondary dark:hover:bg-white/6 dark:hover:text-night-heading'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Who is signed in. Password, profile and log out are in the menu under the avatar. */}
        <div className="shrink-0 px-8 pb-6 pt-3 text-xs text-sidebar-ink dark:text-white/85">
          <p className="truncate text-sidebar-ink dark:text-night-muted">{user?.name} · {user?.role}</p>
        </div>
      </aside>
    </>
  )
}
