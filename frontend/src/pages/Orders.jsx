import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from '../utils/axios'
import LoadingSpinner from '../components/LoadingSpinner'

const statusColor = {
  Pending: 'text-yellow-600 dark:text-yellow-400',
  Confirmed: 'text-green-600 dark:text-green-400',
  Shipped: 'text-blue-600 dark:text-blue-400',
  Delivered: 'text-green-700 dark:text-green-400',
  Cancelled: 'text-red-600 dark:text-red-400'
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/orders')
      .then(r => setOrders(r.data.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading orders..." />

  if (!orders.length) {
    return (
      <div className="text-center py-16">
        <h1 className="page-title mb-2">My Orders</h1>
        <p className="page-subtitle">No orders yet.</p>
        <Link to="/products" className="text-primary-600 hover:underline mt-2 inline-block">Start shopping</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="page-title mb-6">My Orders</h1>
      <div className="space-y-4">
        {orders.map(o => (
          <div key={o._id} className="card p-5">
            <div className="flex flex-wrap justify-between gap-2 mb-3">
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Order ID</p>
                <p className="font-mono text-sm dark:text-slate-200">{o._id}</p>
              </div>
              <div className="text-right">
                <p className={`font-medium ${statusColor[o.status] || ''}`}>{o.status}</p>
                <p className="text-xs text-gray-500 dark:text-slate-400 capitalize">Payment: {o.paymentStatus}</p>
              </div>
            </div>
            <div className="text-sm text-gray-600 dark:text-slate-300 mb-2">
              {o.items?.length} item(s) · ₹{o.totalAmount} · {new Date(o.createdAt).toLocaleDateString()}
            </div>
            <ul className="text-sm space-y-1 dark:text-slate-300">
              {o.items?.map((it, i) => (
                <li key={i}>{it.name || it.product?.name} × {it.quantity}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
