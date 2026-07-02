import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import axios from '../utils/axios'
import ProductCard from '../components/ProductCard'
import Skeleton from '../components/Skeleton'
import { extractProducts } from '../utils/productHelpers'

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const debounceRef = useRef(null)

  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const brand = searchParams.get('brand') || ''
  const page = Number(searchParams.get('page') || 1)
  const [brands, setBrands] = useState([])
  const [searchInput, setSearchInput] = useState(search)

  useEffect(() => {
    setSearchInput(search)
  }, [search])

  useEffect(() => {
    axios.get('/products/categories/list')
      .then(r => setCategories(r.data.categories || []))
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    if (!category) {
      setBrands([])
      return
    }
    axios.get(`/products/brands/list?category=${encodeURIComponent(category)}`)
      .then(r => setBrands(r.data.brands || []))
      .catch(() => setBrands([]))
  }, [category])

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '24' })
    if (category) params.set('category', category)
    if (brand) params.set('brand', brand)

    const endpoint = search.trim()
      ? `/products/search?${params}&q=${encodeURIComponent(search.trim())}`
      : `/products?${params}`

    axios.get(endpoint)
      .then(r => {
        setProducts(extractProducts(r.data))
        setTotal(r.data.total ?? 0)
        setPages(r.data.pages ?? 1)
      })
      .catch(() => { setProducts([]); setTotal(0) })
      .finally(() => setLoading(false))
  }, [search, category, brand, page])

  const setCategory = (name) => {
    const next = new URLSearchParams()
    if (name) next.set('category', name)
    if (search) next.set('search', search)
    setSearchParams(next)
  }

  const setBrand = (name) => {
    const next = new URLSearchParams(searchParams)
    if (name) next.set('brand', name)
    else next.delete('brand')
    next.delete('page')
    setSearchParams(next)
  }

  const setPage = (p) => {
    const next = new URLSearchParams(searchParams)
    next.set('page', String(p))
    setSearchParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearchInput(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const next = new URLSearchParams()
      if (category) next.set('category', category)
      if (brand) next.set('brand', brand)
      if (value.trim()) next.set('search', value.trim())
      setSearchParams(next)
    }, 300)
  }

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
  }, [])

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{category || 'All Products'}</h1>
        <p className="page-subtitle">
          {loading ? 'Loading...' : `${total} products${category ? ` in ${category}` : ''}${brand ? ` · ${brand}` : ''}${search ? ` · "${search}"` : ''}`}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setCategory('')}
          className={`px-4 py-2 rounded-full text-sm font-medium border transition ${!category ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-500'}`}
        >
          All
        </button>
        {categories.map(c => (
          <button
            key={c._id}
            onClick={() => setCategory(c.name)}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition ${category === c.name ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-500'}`}
          >
            {c.name} ({c.productCount})
          </button>
        ))}
      </div>

      {category && brands.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide mb-2">Shop by brand</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setBrand('')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${!brand ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100' : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-600 hover:border-gray-400 dark:hover:border-slate-500'}`}
            >
              All brands
            </button>
            {brands.map(b => (
              <button
                key={b}
                onClick={() => setBrand(b)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${brand === b ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100' : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-600 hover:border-gray-400 dark:hover:border-slate-500'}`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6">
        <input
          value={searchInput}
          onChange={handleSearchChange}
          placeholder="Search electronics — e.g. programming laptop, camera phone, gaming laptop under 80000..."
          className="search-input max-w-md"
        />
      </div>

      {loading ? (
        <Skeleton rows={6} cols={4} />
      ) : products.length ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {products.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-10">
              <button onClick={() => setPage(page - 1)} disabled={page <= 1} className="btn-outline px-4 py-2 disabled:opacity-40">← Prev</button>
              <span className="flex items-center px-4 text-sm text-gray-600 dark:text-slate-400">Page {page} of {pages}</span>
              <button onClick={() => setPage(page + 1)} disabled={page >= pages} className="btn-outline px-4 py-2 disabled:opacity-40">Next →</button>
            </div>
          )}
        </>
      ) : (
        <div className="card text-center text-gray-500 p-12">
          No products found. <Link to="/products" className="text-primary-600 hover:underline">Browse all</Link>
        </div>
      )}
    </div>
  )
}
