import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'

const STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']

const statusClass = {
  Pending: 'status-pending',
  Confirmed: 'status-confirmed',
  Shipped: 'status-shipped',
  Delivered: 'status-delivered',
  Cancelled: 'status-cancelled'
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ status: '', paymentStatus: '', search: '' })
  const [updating, setUpdating] = useState(null)

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filter.status) params.set('status', filter.status)
    if (filter.paymentStatus) params.set('paymentStatus', filter.paymentStatus)
    if (filter.search) params.set('search', filter.search)

    axios.get(`/admin/orders?${params}`)
      .then(r => setOrders(r.data.orders || []))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [filter.status, filter.paymentStatus])

  const updateStatus = async (orderId, status) => {
    setUpdating(orderId)
    try {
      await axios.patch(`/admin/orders/${orderId}/status`, { status })
      toast.success(`Order marked as ${status}`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed')
    } finally {
      setUpdating(null)
    }
  }

  if (loading) return <LoadingSpinner label="Loading orders..." />

  return (
    <div>
      <PageHeader title="Order Management" subtitle="Track and update order lifecycle — Pending → Shipped → Delivered" />

      <div className="flex flex-wrap gap-3 mb-6">
        <select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })} className="select-field w-auto min-w-[140px]">
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filter.paymentStatus} onChange={e => setFilter({ ...filter, paymentStatus: e.target.value })} className="select-field w-auto min-w-[140px]">
          <option value="">All payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
        <input
          value={filter.search}
          onChange={e => setFilter({ ...filter, search: e.target.value })}
          onKeyDown={e => e.key === 'Enter' && load()}
          placeholder="Search by customer or order ID..."
          className="input-field flex-1 min-w-[200px]"
        />
        <button onClick={load} className="btn-primary text-sm">Search</button>
      </div>

      <div className="space-y-4">
        {orders.map(o => (
          <div key={o._id} className="card p-5">
            <div className="flex flex-wrap justify-between gap-3 mb-3">
              <div>
                <p className="text-xs text-muted">Order ID</p>
                <p className="font-mono text-sm text-heading">{o._id}</p>
                <p className="text-sm text-muted mt-1">{o.user?.name} · {o.user?.email}</p>
              </div>
              <div className="text-right">
                <span className={statusClass[o.status] || 'status-pending'}>{o.status}</span>
                <p className="text-xs text-muted capitalize mt-1">Payment: {o.paymentStatus}</p>
                <p className="font-bold text-primary-600 dark:text-primary-400 mt-1">₹{o.totalAmount?.toLocaleString('en-IN')}</p>
                {o.discountAmount > 0 && (
                  <p className="text-xs text-green-600 dark:text-green-400">−₹{o.discountAmount} ({o.couponCode})</p>
                )}
              </div>
            </div>
            <ul className="text-sm mb-3 space-y-1 text-gray-700 dark:text-slate-300">
              {o.items?.map((it, i) => (
                <li key={i}>{it.name} × {it.quantity} — ₹{it.price * it.quantity}</li>
              ))}
            </ul>
            <p className="text-xs text-muted mb-3">{new Date(o.createdAt).toLocaleString()}</p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.filter(s => s !== o.status).map(s => (
                <button
                  key={s}
                  disabled={updating === o._id}
                  onClick={() => updateStatus(o._id, s)}
                  className="btn-outline text-xs py-1.5 px-3 disabled:opacity-50"
                >
                  Mark {s}
                </button>
              ))}
            </div>
          </div>
        ))}
        {!orders.length && <p className="text-center text-muted py-12">No orders found.</p>}
      </div>
    </div>
  )
}
