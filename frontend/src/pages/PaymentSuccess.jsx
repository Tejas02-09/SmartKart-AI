import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import axios from '../utils/axios'
import LoadingSpinner from '../components/LoadingSpinner'

export default function PaymentSuccess() {
  const [params] = useSearchParams()
  const orderId = params.get('orderId')
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!orderId) { setLoading(false); return }
    axios.get(`/orders/${orderId}`)
      .then(r => setOrder(r.data.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false))
  }, [orderId])

  if (loading) return <LoadingSpinner label="Loading order..." />

  return (
    <div className="max-w-lg mx-auto text-center py-12">
      <div className="text-5xl mb-4">✅</div>
      <h1 className="text-2xl font-bold text-green-600 dark:text-green-400 mb-2">Payment Successful</h1>
      <p className="text-gray-600 dark:text-slate-400 mb-6">Your order has been confirmed and payment verified.</p>
      {order && (
        <div className="card p-6 text-left mb-6 space-y-2">
          <div><span className="text-gray-500 dark:text-slate-400">Order ID:</span> <span className="font-mono text-sm dark:text-slate-200">{order._id}</span></div>
          <div><span className="text-gray-500 dark:text-slate-400">Amount:</span> <strong className="dark:text-slate-100">₹{order.totalAmount}</strong></div>
          <div><span className="text-gray-500 dark:text-slate-400">Status:</span> <span className="text-green-600 dark:text-green-400 font-medium">{order.status}</span></div>
        </div>
      )}
      <div className="flex gap-3 justify-center">
        <Link to="/orders" className="btn-primary px-5 py-2.5">View Orders</Link>
        <Link to="/products" className="btn-outline px-5 py-2.5">Continue Shopping</Link>
      </div>
    </div>
  )
}
