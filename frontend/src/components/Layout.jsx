import React, { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { logout } from '../features/auth/authSlice'
import axios from '../utils/axios'
import SmartCartLogo from './SmartCartLogo'
import ThemeToggle from './ThemeToggle'
import AIAssistant from './AIAssistant'

export default function Layout({ children }) {
  const token = useSelector(state => state.auth.token)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState(null)
  const [cartCount, setCartCount] = useState(0)
  const [wishlistCount, setWishlistCount] = useState(0)
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    if (token) {
      axios.get('/auth/profile').then(r => setUser(r.data.user)).catch(() => setUser(null))
      axios.get('/cart').then(r => setCartCount(r.data.cart?.length || 0)).catch(() => setCartCount(0))
      axios.get('/wishlist').then(r => setWishlistCount(r.data.wishlist?.length || 0)).catch(() => setWishlistCount(0))
    } else {
      setUser(null)
      setCartCount(0)
      setWishlistCount(0)
    }
  }, [token, location.pathname])

  useEffect(() => { setMenuOpen(false); setProfileOpen(false) }, [location.pathname])

  const handleSearch = (e) => {
    e.preventDefault()
    const q = search.trim()
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products')
  }

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const navLinks = [
    { to: '/', label: 'Home', end: true },
    { to: '/products', label: 'Shop', end: false }
  ]

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 sticky top-0 z-50 shadow-sm">
        <div className="container">
          <div className="flex items-center justify-between h-16 gap-4">
            <SmartCartLogo />

            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map(l => (
                <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
                  {l.label}
                </NavLink>
              ))}
              {token && (
                <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
                  Orders
                </NavLink>
              )}
            </nav>

            <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:block">
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search premium products..."
                className="search-input"
              />
            </form>

            <div className="flex items-center gap-0.5 shrink-0">
              <ThemeToggle />

              {token ? (
                <>
                  <Link to="/wishlist" className="nav-icon-btn" title="Wishlist">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                    {wishlistCount > 0 && <span className="badge">{wishlistCount}</span>}
                  </Link>
                  <Link to="/cart" className="nav-icon-btn" title="Cart">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                    {cartCount > 0 && <span className="badge">{cartCount}</span>}
                  </Link>
                  {user?.role === 'seller' && (
                    <Link to="/seller" className="nav-link text-primary-600 dark:text-primary-400 hidden lg:inline">Seller Hub</Link>
                  )}
                  {user?.role === 'admin' && (
                    <Link to="/admin" className="nav-link text-primary-600 dark:text-primary-400 hidden lg:inline">Admin</Link>
                  )}
                  <div className="relative">
                    <button
                      onClick={() => setProfileOpen(!profileOpen)}
                      className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                    >
                      <span className="w-8 h-8 bg-gradient-to-br from-primary-500 to-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-semibold shadow-sm">
                        {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                      <span className="text-sm font-medium text-gray-700 dark:text-slate-200 hidden lg:block max-w-[100px] truncate">{user?.name}</span>
                    </button>
                    {profileOpen && (
                      <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700 py-1 z-50">
                        <Link to="/profile" className="block px-4 py-2.5 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700">My Profile</Link>
                        <Link to="/profile?tab=settings" className="block px-4 py-2.5 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700">Settings</Link>
                        <Link to="/orders" className="block px-4 py-2.5 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700">My Orders</Link>
                        <hr className="my-1 border-gray-100 dark:border-slate-700" />
                        <button onClick={handleLogout} className="block w-full text-left px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">Logout</button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Link to="/login" className="nav-link">Login</Link>
                  <Link to="/register" className="btn-primary text-sm py-2 px-4">Sign Up</Link>
                </>
              )}
              <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 ml-1">
                <svg className="w-6 h-6 text-gray-700 dark:text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} /></svg>
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="md:hidden border-t border-gray-100 dark:border-slate-800 py-4 space-y-2">
              <form onSubmit={handleSearch} className="mb-3">
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." className="search-input" />
              </form>
              {navLinks.map(l => (
                <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `block px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-primary-50 dark:bg-slate-800 text-primary-700 dark:text-primary-300' : 'text-gray-600 dark:text-slate-300'}`}>
                  {l.label}
                </NavLink>
              ))}
              {token && (
                <>
                  <Link to="/wishlist" className="block px-3 py-2 text-sm text-gray-600 dark:text-slate-300">Wishlist ({wishlistCount})</Link>
                  <Link to="/cart" className="block px-3 py-2 text-sm text-gray-600 dark:text-slate-300">Cart ({cartCount})</Link>
                  <Link to="/profile" className="block px-3 py-2 text-sm text-gray-600 dark:text-slate-300">Profile</Link>
                  <Link to="/profile?tab=settings" className="block px-3 py-2 text-sm text-gray-600 dark:text-slate-300">Settings</Link>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 container py-8">{children}</main>

      <footer className="bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 mt-auto">
        <div className="container py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-6">
            <div>
              <SmartCartLogo className="mb-3" />
              <p className="text-sm text-gray-500 dark:text-slate-400">Curated global-brand products across 5 categories — quality verified.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Quick Links</h4>
              <div className="flex flex-col gap-2 text-sm text-gray-500 dark:text-slate-400">
                <Link to="/products" className="hover:text-primary-600 dark:hover:text-primary-400">Shop All</Link>
                <Link to="/cart" className="hover:text-primary-600 dark:hover:text-primary-400">Cart</Link>
                <Link to="/profile" className="hover:text-primary-600 dark:hover:text-primary-400">Profile</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Support</h4>
              <p className="text-sm text-gray-500 dark:text-slate-400">Fast delivery · Secure checkout · Easy returns</p>
            </div>
          </div>
          <div className="text-center text-xs text-gray-400 dark:text-slate-500 pt-6 border-t border-gray-100 dark:border-slate-800">
            © {new Date().getFullYear()} SmartCart
          </div>
        </div>
      </footer>

      <AIAssistant />
    </div>
  )
}
