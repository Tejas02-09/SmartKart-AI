import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axios from '../utils/axios'
import ProductCard from '../components/ProductCard'
import PromoCarousel from '../components/PromoCarousel'
import LoadingSpinner from '../components/LoadingSpinner'
import { extractProducts } from '../utils/productHelpers'

const categoryIcons = {
  'Electronics': '📱',
  'Fashion': '👕',
  'Home & Kitchen': '🏠',
  'Sports & Fitness': '🏋️',
  'Books & Stationery': '📚'
}

export default function Home() {
  const token = useSelector(state => state.auth.token)
  const [featured, setFeatured] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    Promise.all([
      axios.get('/products?limit=8'),
      axios.get('/products/categories/list')
    ])
      .then(([prodRes, catRes]) => {
        setFeatured(extractProducts(prodRes.data))
        setCategories(catRes.data.categories || [])
      })
      .catch(() => setLoadError('Could not load products. Check that the backend is running on port 5001.'))
      .finally(() => setLoading(false))
  }, [token])

  return (
    <div>
      <PromoCarousel />

      <section className="mb-10 grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Apple & Samsung', off: '40% OFF', link: '/products?category=Electronics&brand=Apple', color: 'deal-tile bg-blue-50 dark:bg-blue-950/40 border-blue-100 dark:border-blue-800 text-blue-800 dark:text-blue-200' },
          { label: 'Nike & Adidas', off: 'New Arrivals', link: '/products?category=Fashion', color: 'deal-tile bg-rose-50 dark:bg-rose-950/40 border-rose-100 dark:border-rose-800 text-rose-800 dark:text-rose-200' },
          { label: 'Prestige Kitchen', off: 'From ₹499', link: '/products?category=Home%20%26%20Kitchen&brand=Prestige', color: 'deal-tile bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' },
          { label: 'Free Delivery', off: 'Orders ₹999+', link: '/products', color: 'deal-tile bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-800 text-amber-800 dark:text-amber-200' }
        ].map(deal => (
          <Link
            key={deal.label}
            to={deal.link}
            className={deal.color}
          >
            <div className="text-xs font-bold uppercase tracking-wide opacity-80">{deal.off}</div>
            <div className="font-semibold text-sm mt-1">{deal.label}</div>
          </Link>
        ))}
      </section>

      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Shop by Category</h2>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Exactly 100 premium branded products</p>
          </div>
          <Link to="/products" className="text-primary-600 text-sm font-medium hover:underline">View all →</Link>
        </div>
        {loading ? (
          <LoadingSpinner label="Loading categories..." />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {categories.map(cat => (
              <Link
                key={cat._id}
                to={`/products?category=${encodeURIComponent(cat.name)}`}
                className="category-card group"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">{categoryIcons[cat.name] || '🛍️'}</div>
                <div className="font-semibold text-sm text-gray-900 dark:text-slate-100">{cat.name}</div>
                <div className="text-xs text-primary-600 mt-1 font-medium">{cat.productCount} products</div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Featured from Sellers</h2>
          <Link to="/products" className="text-primary-600 text-sm font-medium hover:underline">See all →</Link>
        </div>
        {loading ? (
          <LoadingSpinner label="Loading products..." />
        ) : loadError ? (
          <div className="card p-8 text-center text-red-600 dark:text-red-400">{loadError}</div>
        ) : featured.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {featured.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        ) : (
          <div className="card p-8 text-center text-muted">
            No approved products yet. Run <code className="text-sm">node scripts/seedBrandedCatalog.js</code> on the backend.
          </div>
        )}
      </section>
    </div>
  )
}
