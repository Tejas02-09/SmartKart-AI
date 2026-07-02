import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import axios from '../utils/axios'
import toast from 'react-hot-toast'
import ProductImage, { CATEGORY_BG } from '../components/ProductImage'
import PriceCompare, { getCompareSummary } from '../components/PriceCompare'
import { getCategoryTheme } from '../utils/productHelpers'

const PRICE_COLOR = {
  Electronics: 'text-blue-600 dark:text-blue-400',
  Fashion: 'text-rose-600 dark:text-rose-400',
  'Home & Kitchen': 'text-emerald-600 dark:text-emerald-400',
  'Sports & Fitness': 'text-orange-600 dark:text-orange-400',
  'Books & Stationery': 'text-violet-600 dark:text-violet-400'
}

const BRAND_COLOR = {
  Electronics: 'text-indigo-600 dark:text-indigo-400',
  Fashion: 'text-pink-600 dark:text-pink-400',
  'Home & Kitchen': 'text-teal-600 dark:text-teal-400',
  'Sports & Fitness': 'text-amber-600 dark:text-amber-400',
  'Books & Stationery': 'text-purple-600 dark:text-purple-400'
}

export default function ProductCard({ product }) {
  const [adding, setAdding] = useState(false)
  const [wishlisting, setWishlisting] = useState(false)
  const inStock = product.stock > 0
  const savings = getCompareSummary(product).savings
  const cat = getCategoryTheme(product).name || 'Electronics'
  const priceCls = PRICE_COLOR[cat] || PRICE_COLOR.Electronics
  const brandCls = BRAND_COLOR[cat] || BRAND_COLOR.Electronics
  const cardBorder = {
    Electronics: 'hover:border-blue-200 dark:hover:border-blue-800',
    Fashion: 'hover:border-rose-200 dark:hover:border-rose-800',
    'Home & Kitchen': 'hover:border-emerald-200 dark:hover:border-emerald-800',
    'Sports & Fitness': 'hover:border-orange-200 dark:hover:border-orange-800',
    'Books & Stationery': 'hover:border-violet-200 dark:hover:border-violet-800'
  }[cat]

  const addToCart = async (e) => {
    e.preventDefault()
    setAdding(true)
    try {
      await axios.post('/cart', { productId: product._id, quantity: 1 })
      toast.success('Added to cart')
    } catch {
      toast.error('Please login to add items to cart')
    }
    setAdding(false)
  }

  const addToWishlist = async (e) => {
    e.preventDefault()
    setWishlisting(true)
    try {
      await axios.post('/wishlist', { productId: product._id })
      toast.success('Added to wishlist')
    } catch (err) {
      const msg = err.response?.data?.message
      toast.error(msg === 'Product already in wishlist' ? msg : 'Please login to save items')
    }
    setWishlisting(false)
  }

  return (
    <div className={`product-card ${cardBorder || ''}`}>
      <Link to={`/products/${product._id}`} className="block flex-1 group">
        <div className={`product-image overflow-hidden ${CATEGORY_BG[cat] || ''}`}>
          <ProductImage
            product={product}
            showFrame={false}
            className="group-hover:scale-105"
          />
        </div>
        <div className="p-3">
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-semibold uppercase tracking-wide ${brandCls}`}>{product.brand || 'SmartCart'}</span>
            <span className="text-xs text-gray-400 dark:text-slate-500">{product.category?.name}</span>
          </div>
          <h3 className="font-semibold text-sm mb-1 truncate text-gray-900 dark:text-white">{product.name}</h3>
          <div className="flex items-center justify-between">
            <div className={`text-lg font-bold ${priceCls}`}>₹{product.price?.toLocaleString?.() ?? product.price}</div>
            <div className={`text-xs ${inStock ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
              {inStock ? 'In stock' : 'Out of stock'}
            </div>
          </div>
          {savings > 0 && <PriceCompare product={product} compact />}
        </div>
      </Link>

      <div className="p-3 border-t border-gray-100 dark:border-slate-700 flex gap-2">
        <button
          onClick={addToCart}
          disabled={adding || !inStock}
          className="flex-1 btn-primary text-sm py-2"
        >
          {adding ? 'Adding...' : inStock ? 'Add to Cart' : 'Out of Stock'}
        </button>
        <button
          onClick={addToWishlist}
          disabled={wishlisting}
          title="Add to wishlist"
          className="btn-outline px-3 py-2 text-sm disabled:opacity-50"
        >
          ♥
        </button>
      </div>
    </div>
  )
}
