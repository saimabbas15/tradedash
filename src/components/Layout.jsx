import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '⊞' },
  { to: '/portfolio', label: 'Portfolio', icon: '◈' },
  { to: '/trades', label: 'Trades', icon: '⇄' },
  { to: '/files', label: 'Files', icon: '◧' },
]

const adminItems = [
  { to: '/admin', label: 'Admin', icon: '⚙' },
]

export default function Layout({ children }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()

  const items = profile?.role === 'admin' ? [...navItems, ...adminItems] : navItems

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-bg-card border-r border-border flex flex-col">
        <div className="p-5 border-b border-border">
          <h1 className="text-lg font-bold text-accent">TradeDash</h1>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {items.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-accent/10 text-accent'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-card-hover'
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <p className="text-xs text-text-secondary truncate mb-2">{profile?.email}</p>
          <button
            onClick={handleSignOut}
            className="text-xs text-text-secondary hover:text-danger transition-colors"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto p-6">
        {children}
      </main>
    </div>
  )
}
