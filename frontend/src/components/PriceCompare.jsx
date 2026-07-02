import React from 'react'

function formatInr(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`
}

export function getCompareSummary(product) {
  const smartcart = Number(product?.price) || 0
  const cp = product?.comparePrices || {}
  const amazon = Number(cp.amazon) || 0
  const flipkart = Number(cp.flipkart) || 0
  const others = [amazon, flipkart].filter(n => n > smartcart)
  const savings = others.length ? Math.max(0, Math.min(...others) - smartcart) : 0
  return { smartcart, amazon, flipkart, savings }
}

export default function PriceCompare({ product, compact = false }) {
  const { smartcart, amazon, flipkart, savings } = getCompareSummary(product)
  if (!amazon && !flipkart) return null

  if (compact) {
    if (savings <= 0) return null
    return (
      <span className="price-compare-badge">
        Save {formatInr(savings)} vs others
      </span>
    )
  }

  const rows = [
    { key: 'smartcart', label: 'SmartCart', price: smartcart, highlight: true },
    { key: 'amazon', label: 'Amazon', price: amazon },
    { key: 'flipkart', label: 'Flipkart', price: flipkart }
  ].filter(r => r.price > 0)

  return (
    <div className="price-compare-panel">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-heading">Price Comparison</h3>
        {savings > 0 && (
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-1 rounded-full">
            Lowest on SmartCart
          </span>
        )}
      </div>
      <div className="space-y-2">
        {rows.map(row => (
          <div
            key={row.key}
            className={`price-compare-row ${row.highlight ? 'price-compare-row-best' : ''}`}
          >
            <span className="text-sm font-medium">{row.label}</span>
            <span className={`text-sm font-bold ${row.highlight ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-700 dark:text-slate-200'}`}>
              {formatInr(row.price)}
            </span>
          </div>
        ))}
      </div>
      {savings > 0 && (
        <p className="text-xs text-muted mt-3">
          You save up to {formatInr(savings)} when you buy on SmartCart. Reference prices updated periodically.
        </p>
      )}
    </div>
  )
}