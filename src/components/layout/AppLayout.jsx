import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, FolderKanban, BarChart3, Bell, LogOut, Menu, X, Settings } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/docs', icon: FolderKanban, label: 'Documentation' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/reminders', icon: Bell, label: 'Reminders' },
]

export default function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-brand-black">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-56 bg-brand-gray-900 border-r border-brand-gray-700 z-40
        flex flex-col transition-transform duration-300 lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="px-5 py-5 border-b border-brand-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-brand-accent flex items-center justify-center">
              <span className="font-display font-800 text-brand-black text-xs">RT</span>
            </div>
            <div>
              <p className="font-display font-700 text-sm tracking-wider uppercase text-brand-white leading-tight">
                Right Tech
              </p>
              <p className="font-mono text-[9px] text-brand-accent tracking-widest uppercase">Solutions</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 text-sm font-body transition-colors duration-150
                ${isActive
                  ? 'bg-brand-gray-700 text-brand-accent border-l-2 border-brand-accent'
                  : 'text-brand-gray-400 hover:text-brand-white hover:bg-brand-gray-800'
                }
              `}
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="px-3 pb-4 border-t border-brand-gray-700 pt-3">
          <div className="flex items-center gap-2 px-3 py-2 mb-2">
            {user?.photoURL && (
              <img src={user.photoURL} alt="" className="w-6 h-6 rounded-full"/>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-brand-white text-xs font-medium truncate">Dnyanoba Shirse</p>
              <p className="text-brand-gray-400 text-[10px] font-mono truncate">Founder</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 text-brand-gray-400 hover:text-red-400
                       text-xs font-body transition-colors cursor-pointer"
          >
            <LogOut size={13} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 lg:ml-56 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="h-12 border-b border-brand-gray-700 bg-brand-gray-900/50 backdrop-blur
                           flex items-center px-4 gap-3 sticky top-0 z-20">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden text-brand-gray-400 hover:text-brand-white cursor-pointer"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex-1"/>
          <span className="font-mono text-xs text-brand-gray-600">
            {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
          <div className="w-px h-4 bg-brand-gray-700"/>
          <NavLink to="/reminders" className="text-brand-gray-400 hover:text-brand-accent transition-colors">
            <Bell size={15} />
          </NavLink>
        </header>

        {/* Page content */}
        <main className="flex-1 p-5 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  )
}
