import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { register } from '../features/auth/authSlice'
import SmartCartLogo from '../components/SmartCartLogo'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [accountType, setAccountType] = useState('customer')
  const [shopName, setShopName] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await dispatch(register({
        name,
        email,
        password,
        role: accountType,
        shopName: accountType === 'seller' ? shopName : undefined
      })).unwrap()
      toast.success(accountType === 'seller' ? 'Seller account created! Sign in to list products.' : 'Account created! Please sign in.')
      navigate('/login')
    } catch (err) {
      toast.error(err || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto mt-8">
      <div className="card p-8">
        <div className="text-center mb-6 flex flex-col items-center">
          <SmartCartLogo className="mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Create Account</h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Buy from sellers or register to sell products</p>
        </div>
        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="text-sm text-gray-600 dark:text-slate-400 mb-2 block">I want to</label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setAccountType('customer')} className={`py-2 rounded-lg border text-sm font-medium ${accountType === 'customer' ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300' : 'border-gray-200 dark:border-slate-600'}`}>
                Buy products (Customer)
              </button>
              <button type="button" onClick={() => setAccountType('seller')} className={`py-2 rounded-lg border text-sm font-medium ${accountType === 'seller' ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300' : 'border-gray-200 dark:border-slate-600'}`}>
                Sell products
              </button>
            </div>
          </div>
          {accountType === 'seller' && (
            <div>
              <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Shop Name</label>
              <input value={shopName} onChange={e => setShopName(e.target.value)} required={accountType === 'seller'} placeholder="e.g. TechZone Store" className="input-field" />
            </div>
          )}
          <div>
            <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} required className="input-field" />
          </div>
          <div>
            <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" required className="input-field" />
          </div>
          <div>
            <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Password (min 6 chars)</label>
            <input value={password} onChange={e => setPassword(e.target.value)} type="password" minLength={6} required className="input-field" />
          </div>
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
        <p className="text-sm text-center mt-6 text-gray-500 dark:text-slate-400">
          Already have an account? <Link to="/login" className="text-primary-600 font-medium hover:underline">Sign in</Link>
        </p>
        <p className="text-xs text-center mt-2 text-gray-400 dark:text-slate-500">
          Want to sell? Choose &quot;Sell products&quot; above or use demo seller <span className="font-mono">tech@smartcart.com</span>
        </p>
      </div>
    </div>
  )
}
