import React from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import ThemeToggle from '../ThemeToggle'
import { logout } from '../../features/auth/authSlice'

export default function PortalLayout({ brand, brandSub, links, backTo = '/', backLabel = 'Back to Store', children }) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector(s => s.auth.user)

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <div className="portal-sidebar-brand">
          <Link to={links[0]?.to || '/'} className="text-lg font-bold text-primary-600 dark:text-primary-400">{brand}</Link>
          {brandSub && <p className="text-xs text-gray-500 dark:text-slate-500 mt-1">{brandSub}</p>}
        </div>
        <nav className="p-3 space-y-1 flex-1">
          {links.map(l => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) =>
              `portal-nav-link ${isActive ? 'portal-nav-link-active' : ''}`
            }>{l.icon && <span>{l.icon}</span>}{l.label}</NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-200 dark:border-slate-800">
          <Link to={backTo} className="portal-nav-link text-xs">{backLabel}</Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="portal-topbar">
          <div className="lg:hidden flex gap-2 overflow-x-auto">
            {links.map(l => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) =>
                `text-sm whitespace-nowrap px-2 py-1 rounded ${isActive ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-gray-500 dark:text-slate-400'}`
              }>{l.label}</NavLink>
            ))}
          </div>
          <div className="hidden lg:block text-sm text-gray-500 dark:text-slate-400 truncate">
            {user?.email}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <ThemeToggle />
            <button type="button" onClick={handleLogout} className="btn-outline text-sm py-2 px-3">Logout</button>
          </div>
        </header>
        <main className="p-4 md:p-6 lg:p-8 flex-1">{children}</main>
      </div>
    </div>
  )
}