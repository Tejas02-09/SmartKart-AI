import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from '../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import ProductImage from '../components/ProductImage'

export default function Wishlist() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    axios.get('/wishlist')
      .then(r => {
        const list = (r.data.wishlist || []).filter(i => i.product)
        if (r.data.removedUnavailable > 0) {
          toast.error(`${r.data.removedUnavailable} unavailable item(s) removed from wishlist`)
        }
        setItems(list)
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const remove = async (productId) => {
    try {
      await axios.delete(`/wishlist/${productId}`)
      toast.success('Removed from wishlist')
      load()
    } catch {
      toast.error('Remove failed')
    }
  }

  const moveToCart = async (productId) => {
    try {
      await axios.post(`/wishlist/${productId}/move-to-cart`)
      toast.success('Moved to cart')
      load()
    } catch {
      toast.error('Could not move to cart')
    }
  }

  if (loading) return <LoadingSpinner label="Loading wishlist..." />

  if (!items.length) {
    return (
      <div className="text-center py-16">
        <h1 className="page-title mb-2">My Wishlist</h1>
        <p className="page-subtitle mb-4">Your wishlist is empty.</p>
        <Link to="/products" className="text-primary-600 hover:underline">Browse products</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="page-title mb-6">My Wishlist</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => {
          const p = item.product
          if (!p) return null
          return (
            <div key={item._id} className="card overflow-hidden">
              <Link to={`/products/${p._id}`}>
                <ProductImage product={p} imgClassName="w-full h-44 object-cover" />
              </Link>
              <div className="p-4">
                <Link to={`/products/${p._id}`} className="font-semibold hover:text-primary-600 dark:text-slate-100 dark:hover:text-primary-400">{p.name}</Link>
                <div className="text-primary-600 dark:text-primary-400 font-bold mt-1">₹{p.price}</div>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => moveToCart(p._id)}
                    className="flex-1 btn-primary py-2 text-sm"
                  >
                    Move to Cart
                  </button>
                  <button
                    onClick={() => remove(p._id)}
                    className="px-3 py-2 border border-slate-200 dark:border-slate-600 rounded text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
