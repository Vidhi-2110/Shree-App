import { NavLink } from 'react-router'
import { KeyRound, LogOut, Sparkles, X } from 'lucide-react'
import { menu } from '../../config/menu.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { canAccess } from '../../utils/roles.js'

export default function Sidebar({ open, collapsed, onClose, onChangePassword }) {
  const { user, logout } = useAuth()
  return (
    <>
      {/* Backdrop (mobile only) */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/40 transition-opacity md:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* A drawer on a phone; the soft rose-to-lilac left side of the panel on a desktop (can be hidden with the menu button) */}
      <aside
        style={{ background: 'linear-gradient(180deg, #d9a7c9 0%, #b890c8 55%, #a58ac9 100%)' }}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col text-white transition-transform duration-200 md:static md:z-auto md:shrink-0 md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'md:hidden' : ''}`}
      >
        <div className="flex h-24 shrink-0 items-center justify-between px-8">
          <span className="flex items-center gap-3 text-2xl font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/30"><Sparkles size={17} /></span>
            Shree
          </span>
          <button onClick={onClose} className="text-white/80 md:hidden" aria-label="Close menu">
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
                    ? 'bg-white font-semibold text-brand-navy shadow-sm'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Small links at the bottom */}
        <div className="shrink-0 px-8 pb-6 pt-3 text-xs text-white/85">
          <p className="mb-2 truncate text-white/70">{user?.name} · {user?.role}</p>
          <div className="flex gap-4">
            <button onClick={onChangePassword} className="flex items-center gap-1 underline-offset-2 hover:text-white hover:underline"><KeyRound size={12} /> Password</button>
            <button onClick={() => logout()} className="flex items-center gap-1 underline-offset-2 hover:text-white hover:underline"><LogOut size={12} /> Log out</button>
          </div>
        </div>
      </aside>
    </>
  )
}
