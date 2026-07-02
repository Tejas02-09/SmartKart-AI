import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { login } from '../features/auth/authSlice'
import SmartCartLogo from '../components/SmartCartLogo'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await dispatch(login({ email, password })).unwrap()
      toast.success('Logged in successfully')
      navigate(data.user?.role === 'admin' ? '/admin' : data.user?.role === 'seller' ? '/seller' : '/')
    } catch (err) {
      toast.error(err || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto mt-8">
      <div className="card p-8">
        <div className="text-center mb-6 flex flex-col items-center">
          <SmartCartLogo className="mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Welcome Back</h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Sign in to your SmartCart account</p>
        </div>
        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" required className="input-field" />
          </div>
          <div>
            <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Password</label>
            <input value={password} onChange={e => setPassword(e.target.value)} type="password" required className="input-field" />
          </div>
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <p className="text-sm text-center mt-6 text-gray-500 dark:text-slate-400">
          No account? <Link to="/register" className="text-primary-600 font-medium hover:underline">Create one</Link>
        </p>
        <p className="text-xs text-center mt-3 text-gray-400 dark:text-slate-500">
          Admin: <span className="font-mono">admin@smartcart.com</span> / admin123<br />
          Seller demo: <span className="font-mono">tech@smartcart.com</span> / seller123
        </p>
      </div>
    </div>
  )
}
