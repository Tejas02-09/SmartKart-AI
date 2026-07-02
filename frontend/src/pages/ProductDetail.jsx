import React, { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import axios from '../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import ProductCard from '../components/ProductCard'
import { CATEGORY_BG } from '../components/ProductImage'
import ProductImage from '../components/ProductImage'
import PriceCompare from '../components/PriceCompare'
import { CompareBar, toggleCompareId, getCompareIds } from '../components/ProductCompareAI'
import { getCategoryTheme, getProductGallery } from '../utils/productHelpers'

function StarRating({ rating = 0, count = 0 }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.5
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex text-amber-400 text-lg" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map(i => (
          <span key={i} className={i <= full ? '' : half && i === full + 1 ? 'opacity-60' : 'opacity-25'}>★</span>
        ))}
      </div>
      <span className="text-sm font-semibold text-gray-800 dark:text-slate-200">{rating.toFixed(1)}</span>
      <span className="text-sm text-gray-500 dark:text-slate-400">({count.toLocaleString()} ratings)</span>
    </div>
  )
}

function ImageGallery({ product }) {
  const cat = getCategoryTheme(product).name || 'Electronics'
  const bg = CATEGORY_BG[cat] || CATEGORY_BG.Electronics
  const gallery = getProductGallery(product)
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState(false)

  useEffect(() => {
    setActive(0)
    setZoom(false)
  }, [product._id])

  if (!gallery.length) {
    return (
      <div className="pdp-gallery sticky top-24">
        <div className={`pdp-gallery-main ${bg}`}>
          <ProductImage product={product} showFrame={false} className="pdp-gallery-img" />
        </div>
      </div>
    )
  }

  const current = gallery[active] || gallery[0]
  const displayProduct = { ...product, imageVerified: true, images: [current.url], productImages: [current] }

  return (
    <div className="pdp-gallery sticky top-24">
      <div
        className={`pdp-gallery-main ${bg} ${zoom ? 'pdp-gallery-zoom' : ''}`}
        onClick={() => setZoom((z) => !z)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setZoom((z) => !z)}
        aria-label="Toggle image zoom"
      >
        <ProductImage key={current?.url || 'main'} product={displayProduct} showFrame={false} className="pdp-gallery-img" alt={current?.alt} />
      </div>
      {gallery.length > 1 && (
        <div className="pdp-thumbs" role="tablist" aria-label="Product images">
          {gallery.map((img, i) => (
            <button
              key={img.url}
              type="button"
              role="tab"
              aria-selected={active === i}
              aria-label={img.alt}
              onClick={() => { setActive(i); setZoom(false) }}
              className={`pdp-thumb ${active === i ? 'pdp-thumb-active' : ''}`}
            >
              <ProductImage product={{ ...product, imageVerified: true, images: [img.url], productImages: [img] }} showFrame={false} imgClassName="w-full h-full" alt={img.alt} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const TABS = [
  { id: 'description', label: 'Product Description' },
  { id: 'specs', label: 'Specifications' },
  { id: 'reviews', label: 'Ratings & Reviews' },
  { id: 'shipping', label: 'Shipping & Returns' }
]

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('description')
  const [qty, setQty] = useState(1)
  const [inCompare, setInCompare] = useState(false)

  useEffect(() => {
    setInCompare(getCompareIds().includes(id))
  }, [id])

  useEffect(() => {
    setLoading(true)
    setQty(1)
    axios.get(`/products/${id}`)
      .then(r => {
        const p = r.data.product
        setProduct(p)
        if (p?.category?.name) {
          axios.get(`/products?category=${encodeURIComponent(p.category.name)}&limit=5`)
            .then(res => {
              const items = (res.data.products || []).filter(x => x._id !== p._id).slice(0, 4)
              setRelated(items)
            })
            .catch(() => setRelated([]))
        }
      })
      .catch(() => toast.error('Product not found'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (tab === 'reviews' && id) {
      axios.get(`/products/${id}/reviews`).then(r => setReviews(r.data.reviews || [])).catch(() => setReviews([]))
    }
  }, [tab, id])

  const addToCart = async (goCheckout = false) => {
    try {
      await axios.post('/cart', { productId: id, quantity: qty })
      toast.success('Added to cart')
      navigate(goCheckout ? '/checkout' : '/cart')
    } catch {
      toast.error('Please login to add items to cart')
    }
  }

  const addToWishlist = async () => {
    try {
      await axios.post('/wishlist', { productId: id })
      toast.success('Added to wishlist')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Please login to save items')
    }
  }

  const handleCompareToggle = () => {
    const ids = toggleCompareId(id)
    setInCompare(ids.includes(id))
    window.dispatchEvent(new Event('compare-updated'))
    toast.success(ids.includes(id) ? 'Added to compare' : 'Removed from compare')
  }

  const goCompare = (ids) => navigate(`/compare?ids=${ids.join(',')}`)

  if (loading) return <LoadingSpinner label="Loading product..." />
  if (!product) return <div className="text-center text-gray-500 py-12">Product not found.</div>

  const inStock = product.stock > 0
  const mrp = product.mrp || Math.round(product.price * 1.2)
  const discount = product.discount ?? Math.round((1 - product.price / mrp) * 100)
  const highlights = product.highlights || []
  const specs = product.specifications || {}
  const longDesc = product.longDescription || product.description || ''
  const paragraphs = longDesc.split('\n\n').filter(Boolean)

  return (
    <div className="pdp-page">
      {/* Breadcrumb */}
      <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/products?category=${encodeURIComponent(product.category?.name || '')}`}>
          {product.category?.name || 'Shop'}
        </Link>
        <span>/</span>
        <span className="text-gray-700 dark:text-slate-300 truncate max-w-[200px] sm:max-w-md">{product.name}</span>
      </nav>

      {/* Hero: gallery + buy box */}
      <div className="pdp-hero card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-8 p-4 sm:p-6 lg:p-8">
          <ImageGallery product={product} />

          <div className="pdp-buybox lg:py-2">
            {product.brand && (
              <Link
                to={`/products?category=${encodeURIComponent(product.category?.name || '')}&brand=${encodeURIComponent(product.brand)}`}
                className="text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline uppercase tracking-wide"
              >
                {product.brand}
              </Link>
            )}

            <h1 className="pdp-title">{product.name}</h1>

            {product.subcategory && (
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 uppercase tracking-wide">{product.subcategory}</p>
            )}

            {product.seller?.shopName && (
              <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                Sold by <span className="font-semibold text-primary-600 dark:text-primary-400">{product.seller.shopName}</span>
              </p>
            )}

            <StarRating rating={product.ratingsAverage || 4.2} count={product.ratingsCount || 0} />

            <div className="pdp-price-block">
              <div className="flex items-end gap-3 flex-wrap">
                <span className="pdp-price">₹{product.price?.toLocaleString('en-IN')}</span>
                {mrp > product.price && (
                  <>
                    <span className="pdp-mrp">M.R.P.: ₹{mrp.toLocaleString('en-IN')}</span>
                    <span className="pdp-discount">{discount}% off</span>
                  </>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Inclusive of all taxes · Free delivery on orders above ₹999</p>
            </div>

            <div className="mt-4">
              <PriceCompare product={product} />
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600 dark:text-slate-400">
              {product.sku && <p><span className="font-medium text-gray-800 dark:text-slate-200">SKU:</span> {product.sku}</p>}
              {product.deliveryTime && <p><span className="font-medium text-gray-800 dark:text-slate-200">Delivery:</span> {product.deliveryTime}</p>}
              {product.warranty && <p><span className="font-medium text-gray-800 dark:text-slate-200">Warranty:</span> {product.warranty}</p>}
            </div>

            {highlights.length > 0 && (
              <ul className="pdp-highlights">
                {highlights.map((h, i) => (
                  <li key={i}>
                    <svg className="w-4 h-4 text-green-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className={`pdp-stock ${inStock ? 'pdp-stock-in' : 'pdp-stock-out'}`}>
              {inStock ? (
                <><span className="font-semibold text-green-700 dark:text-green-400">In Stock</span> — {product.stock} units available</>
              ) : (
                'Currently out of stock'
              )}
            </div>

            {inStock && (
              <div className="flex items-center gap-3 mt-4">
                <span className="text-sm font-medium text-gray-600 dark:text-slate-400">Quantity:</span>
                <div className="pdp-qty">
                  <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="Decrease">−</button>
                  <span>{qty}</span>
                  <button type="button" onClick={() => setQty(q => Math.min(product.stock, q + 1))} aria-label="Increase">+</button>
                </div>
              </div>
            )}

            <div className="pdp-actions">
              <button type="button" onClick={() => addToCart(false)} disabled={!inStock} className="pdp-btn-cart">
                Add to Cart
              </button>
              <button type="button" onClick={() => addToCart(true)} disabled={!inStock} className="pdp-btn-buy">
                Buy Now
              </button>
              <button type="button" onClick={addToWishlist} className="pdp-btn-wish" title="Add to wishlist">
                ♥
              </button>
              <button
                type="button"
                onClick={handleCompareToggle}
                className={`pdp-btn-wish ${inCompare ? 'ring-2 ring-primary-500' : ''}`}
                title="Add to AI compare"
              >
                ⚖
              </button>
            </div>

            <div className="pdp-trust">
              <div className="pdp-trust-item">
                <span>🚚</span>
                <div><strong>Fast Delivery</strong><p>2–5 business days</p></div>
              </div>
              <div className="pdp-trust-item">
                <span>↩️</span>
                <div><strong>7-Day Returns</strong><p>Easy replacement policy</p></div>
              </div>
              <div className="pdp-trust-item">
                <span>✓</span>
                <div><strong>100% Authentic</strong><p>Official brand products</p></div>
              </div>
            </div>

            <p className="text-xs text-gray-400 dark:text-slate-500 mt-4">
              Sold by <strong className="text-gray-600 dark:text-slate-300">SmartCart</strong>
              {product.specifications?.['SmartCart SKU'] && ` · SKU: ${product.specifications['SmartCart SKU']}`}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="pdp-tabs card mt-6 overflow-hidden">
        <div className="pdp-tab-bar">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`pdp-tab ${tab === t.id ? 'pdp-tab-active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="pdp-tab-panel">
          {tab === 'description' && (
            <div className="pdp-desc">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">About this item</h2>
              {paragraphs.map((p, i) => (
                <p key={i} className="mb-4 text-gray-700 dark:text-slate-300 leading-relaxed text-[15px]">{p}</p>
              ))}
              {product.description && !longDesc.includes(product.description) && (
                <p className="text-gray-700 dark:text-slate-300 leading-relaxed">{product.description}</p>
              )}
            </div>
          )}

          {tab === 'specs' && (
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Technical Details</h2>
              <table className="pdp-spec-table">
                <tbody>
                  {Object.entries(specs).map(([k, v]) => (
                    <tr key={k}>
                      <th>{k}</th>
                      <td>{v}</td>
                    </tr>
                  ))}
                  <tr>
                    <th>Category</th>
                    <td>{product.category?.name}</td>
                  </tr>
                  <tr>
                    <th>Availability</th>
                    <td>{inStock ? `${product.stock} in stock` : 'Out of stock'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {tab === 'reviews' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Customer Reviews</h2>
                  <StarRating rating={product.ratingsAverage || 4.2} count={product.ratingsCount || 0} />
                </div>
              </div>
              {reviews.length ? (
                <div className="space-y-4">
                  {reviews.map(r => (
                    <div key={r._id} className="pdp-review">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-amber-400">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                        <span className="text-sm font-medium">{r.user?.name || 'Customer'}</span>
                      </div>
                      <p className="text-gray-700 dark:text-slate-300 text-sm">{r.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-slate-400 text-sm py-6 text-center">
                  No written reviews yet. Be the first to review after purchase!
                </p>
              )}
            </div>
          )}

          {tab === 'shipping' && (
            <div className="pdp-desc space-y-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Shipping & Returns</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/80 border border-gray-100 dark:border-slate-700">
                  <h3 className="font-semibold mb-2">Delivery</h3>
                  <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-1 list-disc list-inside">
                    <li>Standard delivery: 2–5 business days</li>
                    <li>Free shipping on orders above ₹999</li>
                    <li>Track order from My Orders page</li>
                    <li>Cash on Delivery available</li>
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/80 border border-gray-100 dark:border-slate-700">
                  <h3 className="font-semibold mb-2">Returns</h3>
                  <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-1 list-disc list-inside">
                    <li>7-day easy return policy</li>
                    <li>Product must be unused with tags</li>
                    <li>Refund within 5–7 business days</li>
                    <li>Replacement for defective items</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Customers also viewed</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}

      <CompareBar onNavigate={goCompare} />
    </div>
  )
}
