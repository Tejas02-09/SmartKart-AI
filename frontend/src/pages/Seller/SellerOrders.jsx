import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'

export default function SellerOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/seller/orders')
      .then(r => setOrders(r.data.orders || []))
      .catch(() => toast.error('Failed to load sales'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading sales orders..." />

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

  return (
    <div>
      <PageHeader title="Sales Orders" subtitle="Orders from buyers containing your products" />
      <div className="space-y-4">
        {orders.map(o => (
          <div key={o._id} className="card p-5">
            <div className="flex flex-wrap justify-between gap-3 mb-3">
              <div>
                <p className="text-xs text-muted">Order ID</p>
                <p className="font-mono text-sm text-heading">{o._id}</p>
                <p className="text-sm text-muted mt-1">Buyer: {o.buyer?.name} · {o.buyer?.email}</p>
              </div>
              <div className="text-right">
                <span className={`status-${(o.status || 'pending').toLowerCase()}`}>{o.status}</span>
                <p className="font-bold text-primary-600 dark:text-primary-400 mt-2">{fmt(o.subtotal)}</p>
              </div>
            </div>
            <ul className="text-sm space-y-1 text-gray-700 dark:text-slate-300">
              {o.items?.map((it, i) => (
                <li key={i}>{it.name} × {it.quantity} — {fmt((it.price || 0) * it.quantity)}</li>
              ))}
            </ul>
            <p className="text-xs text-muted mt-3">{new Date(o.createdAt).toLocaleString()}</p>
          </div>
        ))}
        {!orders.length && <p className="text-center text-muted py-12">No sales yet. List products to start selling.</p>}
      </div>
    </div>
  )
}
