import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axios from '../utils/axios'
import ProductImage from '../components/ProductImage'
import LoadingSpinner from './LoadingSpinner'

const GRADIENTS = [
  'from-indigo-700 via-blue-600 to-cyan-500',
  'from-rose-600 via-pink-500 to-orange-400',
  'from-emerald-700 via-teal-600 to-green-500',
  'from-orange-600 via-amber-500 to-yellow-400',
  'from-violet-700 via-purple-600 to-fuchsia-500',
  'from-primary-700 via-primary-600 to-indigo-500',
  'from-sky-700 via-blue-600 to-indigo-500',
  'from-fuchsia-700 via-pink-600 to-rose-500'
]

const INTERVAL_MS = 5500

function formatInr(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`
}

function savingsOf(p) {
  const sc = Number(p.price) || 0
  const others = [p.comparePrices?.amazon, p.comparePrices?.flipkart].filter(n => n > sc)
  return others.length ? Math.min(...others) - sc : 0
}

export default function PromoCarousel() {
  const token = useSelector(state => state.auth.token)
  const [slides, setSlides] = useState([])
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [loading, setLoading] = useState(true)
  const total = slides.length

  useEffect(() => {
    setLoading(true)
    const seed = Date.now() + (token ? 1 : 0)
    axios.get(`/products/promotions/list?limit=8&seed=${seed}`)
      .then(r => {
        const products = r.data.products || []
        setSlides(products)
        setActive(0)
      })
      .catch(() => setSlides([]))
      .finally(() => setLoading(false))
  }, [token])

  const next = useCallback(() => setActive(i => (total ? (i + 1) % total : 0)), [total])
  const prev = useCallback(() => setActive(i => (total ? (i - 1 + total) % total : 0)), [total])

  useEffect(() => {
    if (paused || total <= 1) return undefined
    const id = setInterval(next, INTERVAL_MS)
    return () => clearInterval(id)
  }, [next, paused, total])

  if (loading) {
    return (
      <section className="mb-10 rounded-2xl overflow-hidden shadow-lg bg-gray-100 dark:bg-slate-800 h-[220px] sm:h-[280px] md:h-[360px] flex items-center justify-center">
        <LoadingSpinner label="Loading deals..." />
      </section>
    )
  }

  if (!total) return null

  return (
    <section
      className="relative mb-10 rounded-2xl overflow-hidden shadow-lg group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Promotional products"
    >
      <div className="relative h-[220px] sm:h-[280px] md:h-[360px]">
        {slides.map((product, i) => {
          const gradient = GRADIENTS[i % GRADIENTS.length]
          const savings = savingsOf(product)
          const discount = product.discount || (product.mrp ? Math.round((1 - product.price / product.mrp) * 100) : 0)
          return (
            <Link
              key={product._id}
              to={`/products/${product._id}`}
              className={`absolute inset-0 block transition-opacity duration-700 ease-in-out ${i === active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}
              aria-hidden={i !== active}
            >
              <div className={`absolute inset-0 bg-gradient-to-r ${gradient}`} />
              <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-2xl overflow-hidden bg-white/10 backdrop-blur border border-white/20 shadow-xl">
                <ProductImage product={product} showFrame={false} className="scale-90" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
              <div className="relative z-10 h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 max-w-xl text-white pr-40 sm:pr-52">
                <span className="inline-block w-fit bg-white/20 backdrop-blur-sm text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                  {discount > 0 ? `${discount}% OFF` : savings > 0 ? `Save ${formatInr(savings)}` : 'Hot Deal'}
                </span>
                <p className="text-xs uppercase tracking-wide text-white/80 font-semibold">{product.brand}</p>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold leading-tight drop-shadow-sm line-clamp-2">
                  {product.name}
                </h2>
                <p className="mt-2 text-lg sm:text-xl font-bold">{formatInr(product.price)}</p>
                {savings > 0 && (
                  <p className="text-sm text-emerald-200 mt-1">Cheaper than Amazon / Flipkart</p>
                )}
                <span className="mt-4 inline-flex w-fit items-center gap-2 bg-white text-gray-900 font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-gray-100 transition shadow-md">
                  Shop Now
                  <span aria-hidden>→</span>
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      {total > 1 && (
        <>
          <button type="button" onClick={(e) => { e.preventDefault(); prev() }} className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 text-gray-800 shadow-md hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center" aria-label="Previous slide">‹</button>
          <button type="button" onClick={(e) => { e.preventDefault(); next() }} className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 text-gray-800 shadow-md hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center" aria-label="Next slide">›</button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {slides.map((product, i) => (
              <button key={product._id} type="button" onClick={(e) => { e.preventDefault(); setActive(i) }} className={`h-2 rounded-full transition-all ${i === active ? 'w-8 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'}`} aria-label={`Go to slide ${i + 1}`} aria-current={i === active ? 'true' : undefined} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}