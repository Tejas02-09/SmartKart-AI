import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import axios from '../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import { ThemeSettings } from '../components/ThemeToggle'

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'personal', label: 'Personal Info', icon: '👤' },
  { id: 'addresses', label: 'Addresses', icon: '📍' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
  { id: 'security', label: 'Security', icon: '🔒' }
]

const emptyAddress = { label: 'Home', line1: '', city: '', state: '', postalCode: '', country: 'India' }

export default function Profile() {
  const [user, setUser] = useState(null)
  const [orders, setOrders] = useState([])
  const [wishlistCount, setWishlistCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(searchParams.get('tab') || 'overview')
  const [form, setForm] = useState({ name: '', phoneNumber: '', age: '' })
  const [addressForm, setAddressForm] = useState(emptyAddress)
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '' })
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([
      axios.get('/auth/profile'),
      axios.get('/orders').catch(() => ({ data: { orders: [] } })),
      axios.get('/wishlist').catch(() => ({ data: { wishlist: [] } }))
    ])
      .then(([profile, ordersRes, wishRes]) => {
        const u = profile.data.user
        setUser(u)
        setForm({ name: u.name || '', phoneNumber: u.phoneNumber || '', age: u.age || '' })
        setOrders(ordersRes.data.orders || [])
        setWishlistCount(wishRes.data.wishlist?.length || 0)
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    const t = searchParams.get('tab')
    if (t && TABS.some(x => x.id === t)) setTab(t)
  }, [searchParams])

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await axios.put('/users/profile', form)
      setUser(res.data.user)
      toast.success('Profile updated')
    } catch {
      toast.error('Could not update profile')
    }
    setSaving(false)
  }

  const saveAddress = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const addresses = [...(user.addresses || []), addressForm]
      const res = await axios.put('/users/profile', { addresses })
      setUser(res.data.user)
      setAddressForm(emptyAddress)
      toast.success('Address added')
    } catch {
      toast.error('Could not save address')
    }
    setSaving(false)
  }

  const removeAddress = async (index) => {
    const addresses = user.addresses.filter((_, i) => i !== index)
    try {
      const res = await axios.put('/users/profile', { addresses })
      setUser(res.data.user)
      toast.success('Address removed')
    } catch {
      toast.error('Could not remove address')
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await axios.put('/users/change-password', passwordForm)
      toast.success('Password changed')
      setPasswordForm({ oldPassword: '', newPassword: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed')
    }
    setSaving(false)
  }

  if (loading) return <LoadingSpinner label="Loading profile..." />
  if (!user) return <div className="text-center text-gray-500 dark:text-slate-400 py-12">Could not load profile.</div>

  const paidOrders = orders.filter(o => o.isPaid || o.paymentStatus === 'paid')

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Account</h1>
        <p className="page-subtitle">Manage your profile, addresses, and orders</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <aside className="card p-3 h-fit">
          <div className="flex items-center gap-3 p-3 mb-2 border-b border-gray-100 dark:border-slate-700">
            <span className="w-12 h-12 bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 rounded-full flex items-center justify-center text-lg font-bold">
              {user.name?.charAt(0)?.toUpperCase()}
            </span>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">{user.name}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400 truncate max-w-[140px]">{user.email}</p>
            </div>
          </div>
          <nav className="space-y-1">
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`profile-tab ${tab === t.id ? 'profile-tab-active' : ''}`}
              >
                <span>{t.icon}</span> {t.label}
              </button>
            ))}
            <Link to="/orders" className="profile-tab">
              <span>📦</span> Order History
            </Link>
            <Link to="/wishlist" className="profile-tab">
              <span>♥</span> Wishlist
            </Link>
          </nav>
        </aside>

        {/* Content */}
        <div className="lg:col-span-3 space-y-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="card p-5">
                  <p className="text-sm text-gray-500 dark:text-slate-400">Total Orders</p>
                  <p className="text-3xl font-bold text-primary-600 mt-1">{orders.length}</p>
                </div>
                <div className="card p-5">
                  <p className="text-sm text-gray-500 dark:text-slate-400">Paid Orders</p>
                  <p className="text-3xl font-bold text-green-600 mt-1">{paidOrders.length}</p>
                </div>
                <div className="card p-5">
                  <p className="text-sm text-gray-500 dark:text-slate-400">Wishlist Items</p>
                  <p className="text-3xl font-bold text-accent-500 mt-1">{wishlistCount}</p>
                </div>
              </div>
              <div className="card p-6">
                <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Account Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div><span className="text-gray-500 dark:text-slate-400">Name</span><p className="font-medium mt-0.5 dark:text-slate-200">{user.name}</p></div>
                  <div><span className="text-gray-500 dark:text-slate-400">Email</span><p className="font-medium mt-0.5 dark:text-slate-200">{user.email}</p></div>
                  <div><span className="text-gray-500 dark:text-slate-400">Phone</span><p className="font-medium mt-0.5 dark:text-slate-200">{user.phoneNumber || '—'}</p></div>
                  <div><span className="text-gray-500 dark:text-slate-400">Role</span><p className="font-medium mt-0.5 capitalize dark:text-slate-200">{user.role || 'user'}</p></div>
                </div>
              </div>
              {orders.slice(0, 3).length > 0 && (
                <div className="card p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="font-semibold text-gray-900 dark:text-white">Recent Orders</h2>
                    <Link to="/orders" className="text-sm text-primary-600 hover:underline">View all</Link>
                  </div>
                  <div className="space-y-3">
                    {orders.slice(0, 3).map(o => (
                      <div key={o._id} className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-slate-700 last:border-0">
                        <div>
                          <p className="text-sm font-medium dark:text-slate-200">{o.items?.length} item(s)</p>
                          <p className="text-xs text-gray-500 dark:text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm dark:text-slate-200">₹{o.totalAmount}</p>
                          <p className="text-xs capitalize text-gray-500 dark:text-slate-400">{o.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'personal' && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Edit Personal Info</h2>
              <form onSubmit={saveProfile} className="space-y-4 max-w-md">
                <div>
                  <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Full Name</label>
                  <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Phone Number</label>
                  <input className="input-field" value={form.phoneNumber} onChange={e => setForm({ ...form, phoneNumber: e.target.value })} placeholder="+91 9876543210" />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Age</label>
                  <input type="number" className="input-field" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
                </div>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Changes'}</button>
              </form>
            </div>
          )}

          {tab === 'addresses' && (
            <>
              <div className="card p-6">
                <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Saved Addresses</h2>
                {user.addresses?.length ? (
                  <div className="space-y-3 mb-6">
                    {user.addresses.map((addr, i) => (
                      <div key={i} className="flex justify-between items-start p-4 bg-gray-50 dark:bg-slate-800/80 rounded-lg">
                        <div>
                          <p className="font-medium text-sm dark:text-slate-200">{addr.label || 'Address'}</p>
                          <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">{addr.line1}, {addr.city}, {addr.state} {addr.postalCode}</p>
                          <p className="text-xs text-gray-400 dark:text-slate-500">{addr.country}</p>
                        </div>
                        <button onClick={() => removeAddress(i)} className="text-red-500 text-sm hover:underline">Remove</button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-slate-400 text-sm mb-6">No addresses saved yet.</p>
                )}
              </div>
              <div className="card p-6">
                <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Add New Address</h2>
                <form onSubmit={saveAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                  <input className="input-field" placeholder="Label (Home, Office)" value={addressForm.label} onChange={e => setAddressForm({ ...addressForm, label: e.target.value })} />
                  <input className="input-field sm:col-span-2" placeholder="Address line" value={addressForm.line1} onChange={e => setAddressForm({ ...addressForm, line1: e.target.value })} required />
                  <input className="input-field" placeholder="City" value={addressForm.city} onChange={e => setAddressForm({ ...addressForm, city: e.target.value })} required />
                  <input className="input-field" placeholder="State" value={addressForm.state} onChange={e => setAddressForm({ ...addressForm, state: e.target.value })} required />
                  <input className="input-field" placeholder="Postal code" value={addressForm.postalCode} onChange={e => setAddressForm({ ...addressForm, postalCode: e.target.value })} required />
                  <input className="input-field" placeholder="Country" value={addressForm.country} onChange={e => setAddressForm({ ...addressForm, country: e.target.value })} />
                  <button type="submit" disabled={saving} className="btn-primary sm:col-span-2 w-fit">{saving ? 'Saving...' : 'Add Address'}</button>
                </form>
              </div>
            </>
          )}

          {tab === 'settings' && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 dark:text-white mb-1">Appearance</h2>
              <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">Bright mode or dark mode — your choice.</p>
              <ThemeSettings />
            </div>
          )}

          {tab === 'security' && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Change Password</h2>
              <form onSubmit={changePassword} className="space-y-4 max-w-md">
                <div>
                  <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">Current Password</label>
                  <input type="password" className="input-field" value={passwordForm.oldPassword} onChange={e => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })} required />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-slate-400 mb-1 block">New Password (min 6 chars)</label>
                  <input type="password" className="input-field" minLength={6} value={passwordForm.newPassword} onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required />
                </div>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Updating...' : 'Update Password'}</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
