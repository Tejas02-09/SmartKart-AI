import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import ProductImage from '../components/ProductImage'

export default function CartPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/cart')
      const list = (res.data.cart || []).filter(it => it.product)
      if (res.data.removedUnavailable > 0) {
        toast.error(`${res.data.removedUnavailable} unavailable item(s) removed from cart`)
      }
      setItems(list)
    } catch {
      setItems([])
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const remove = async (productId) => {
    try {
      await axios.delete(`/cart/${productId}`)
      toast.success('Removed from cart')
      load()
    } catch {
      toast.error('Remove failed')
    }
  }

  const updateQty = async (productId, qty) => {
    if (qty < 1) return
    try {
      await axios.put(`/cart/update/${productId}`, { quantity: qty })
      load()
    } catch {
      toast.error('Update failed')
    }
  }

  const total = items.reduce((s, i) => s + (i.quantity * (i.product?.price || 0)), 0)

  if (loading) return <LoadingSpinner label="Loading cart..." />

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <h1 className="page-title mb-2">Your Cart</h1>
        <p className="page-subtitle">Your cart is empty. Browse products to add items.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Shopping Cart</h1>
        <p className="page-subtitle">{items.length} item(s) in your cart</p>
      </div>
      <div className="grid gap-4">
        {items.map(it => {
          const product = it.product
          if (!product?._id) return null
          return (
          <div key={it._id || product._id} className="card flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4">
            <ProductImage product={product} imgClassName="w-full sm:w-28 h-32 sm:h-24 object-cover rounded" />
            <div className="flex-1">
              <div className="font-semibold">{product.name}</div>
              <div className="text-sm text-gray-600 dark:text-slate-400">₹{product.price} each</div>
              <div className="mt-2 flex items-center gap-2">
                <button onClick={() => updateQty(product._id, it.quantity - 1)} className="px-2.5 py-1 border border-slate-200 dark:border-slate-600 rounded hover:bg-gray-50 dark:hover:bg-slate-700 dark:text-slate-200">−</button>
                <span className="px-3 font-medium dark:text-slate-200">{it.quantity}</span>
                <button onClick={() => updateQty(product._id, it.quantity + 1)} className="px-2.5 py-1 border border-slate-200 dark:border-slate-600 rounded hover:bg-gray-50 dark:hover:bg-slate-700 dark:text-slate-200">+</button>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="text-lg font-bold">₹{(product.price || 0) * it.quantity}</div>
              <button onClick={() => remove(product._id)} className="text-red-600 text-sm hover:underline">Remove</button>
            </div>
          </div>
          )
        })}
      </div>

      <div className="mt-6 card p-6 max-w-md ml-auto space-y-4">
        <div className="flex justify-between text-lg font-semibold">
          <span>Total</span>
          <span className="text-primary-600">₹{total}</span>
        </div>
        <button onClick={() => navigate('/checkout')} className="btn-primary w-full">
          Proceed to Checkout
        </button>
      </div>
    </div>
  )
}
