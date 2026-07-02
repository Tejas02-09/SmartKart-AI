import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'

export default function PaymentFailed() {
  const [params] = useSearchParams()
  const orderId = params.get('orderId')

  return (
    <div className="max-w-lg mx-auto text-center py-12">
      <div className="text-5xl mb-4">❌</div>
      <h1 className="text-2xl font-bold text-red-600 dark:text-red-400 mb-2">Payment Failed</h1>
      <p className="text-gray-600 dark:text-slate-400 mb-2">Your payment was not completed. The order was not marked as paid.</p>
      {orderId && <p className="text-sm text-gray-400 dark:text-slate-500 mb-6 font-mono">Order: {orderId}</p>}
      <div className="flex gap-3 justify-center">
        <Link to="/checkout" className="btn-primary px-5 py-2.5">Try Again</Link>
        <Link to="/cart" className="btn-outline px-5 py-2.5">Back to Cart</Link>
      </div>
    </div>
  )
}
