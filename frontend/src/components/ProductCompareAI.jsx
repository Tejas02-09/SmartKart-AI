import React, { useEffect, useState } from 'react'
import axios from '../utils/axios'
import LoadingSpinner from './LoadingSpinner'
import ProductImage from './ProductImage'

const COMPARE_KEY = 'smartcart_compare_ids'

export function getCompareIds() {
  try {
    const raw = localStorage.getItem(COMPARE_KEY)
    const ids = raw ? JSON.parse(raw) : []
    return Array.isArray(ids) ? ids.filter(Boolean).slice(0, 4) : []
  } catch {
    return []
  }
}

export function setCompareIds(ids) {
  localStorage.setItem(COMPARE_KEY, JSON.stringify([...new Set(ids)].slice(0, 4)))
}

export function toggleCompareId(id) {
  const ids = getCompareIds()
  const idx = ids.indexOf(id)
  if (idx >= 0) ids.splice(idx, 1)
  else if (ids.length < 4) ids.push(id)
  setCompareIds(ids)
  return ids
}

export function CompareBar({ onNavigate }) {
  const [ids, setIds] = useState(getCompareIds())

  useEffect(() => {
    const sync = () => setIds(getCompareIds())
    window.addEventListener('storage', sync)
    window.addEventListener('compare-updated', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('compare-updated', sync)
    }
  }, [])

  if (ids.length < 2) return null

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-2 rounded-full shadow-lg bg-primary-600 text-white text-sm">
      <span>{ids.length} products selected</span>
      <button
        type="button"
        onClick={() => onNavigate?.(ids)}
        className="bg-white text-primary-700 px-3 py-1 rounded-full font-semibold hover:bg-primary-50"
      >
        AI Compare
      </button>
      <button
        type="button"
        onClick={() => {
          setCompareIds([])
          setIds([])
          window.dispatchEvent(new Event('compare-updated'))
        }}
        className="opacity-80 hover:opacity-100"
      >
        Clear
      </button>
    </div>
  )
}

export default function ProductCompareAI({ productIds = [] }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!productIds.length || productIds.length < 2) {
      setError('Select at least 2 products to compare')
      setLoading(false)
      return
    }
    setLoading(true)
    axios.post('/ai/compare', { productIds })
      .then((r) => setData(r.data))
      .catch((err) => setError(err.response?.data?.message || 'Comparison failed'))
      .finally(() => setLoading(false))
  }, [productIds.join(',')])

  if (loading) return <LoadingSpinner label="Running AI spec comparison..." />
  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!data) return null

  const { matrix, summary, recommendation, products } = data

  return (
    <div className="space-y-6">
      <div className="card p-6 bg-gradient-to-br from-primary-50 to-white dark:from-slate-900 dark:to-slate-800 border border-primary-100 dark:border-slate-700">
        <h2 className="text-xl font-bold text-heading mb-2">AI Product Comparison</h2>
        <p className="text-sm text-muted mb-4">{summary}</p>
        <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
          <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Recommendation</p>
          <p className="text-sm text-emerald-900 dark:text-emerald-200 mt-1">
            <strong>{recommendation.productName}</strong> — {recommendation.reason}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {products.map((p) => (
          <div key={p._id} className="card p-3 text-center">
            <ProductImage product={p} imgClassName="w-20 h-20 object-contain mx-auto mb-2" />
            <p className="text-xs font-medium line-clamp-2">{p.name}</p>
            <p className="text-sm font-bold text-primary-600 mt-1">₹{p.price?.toLocaleString('en-IN')}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-slate-700">
              <th className="text-left p-3 font-semibold">Dimension</th>
              {products.map((p) => (
                <th key={p._id} className="p-3 text-left font-medium min-w-[140px]">{p.brand}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => (
              <tr key={row.dimension} className="border-b border-gray-100 dark:border-slate-800">
                <td className="p-3 font-semibold text-heading">{row.dimension}</td>
                {row.products.map((cell) => (
                  <td key={cell.id} className={`p-3 ${cell.winner ? 'bg-emerald-50 dark:bg-emerald-950/20' : ''}`}>
                    <div className="flex items-center gap-1">
                      {cell.winner && <span className="text-emerald-600 text-xs font-bold">Best</span>}
                      <span className="text-xs text-muted">Score {cell.score}</span>
                    </div>
                    <p className="text-xs mt-1 text-gray-600 dark:text-slate-400">{cell.evidence}</p>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
