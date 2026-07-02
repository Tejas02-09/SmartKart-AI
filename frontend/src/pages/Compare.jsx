import React, { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductCompareAI, { getCompareIds } from '../components/ProductCompareAI'

export default function Compare() {
  const [params] = useSearchParams()
  const ids = useMemo(() => {
    const fromUrl = params.get('ids')
    if (fromUrl) return fromUrl.split(',').filter(Boolean)
    return getCompareIds()
  }, [params])

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <nav className="text-sm text-muted mb-4">
        <Link to="/" className="hover:text-primary-600">Home</Link>
        <span className="mx-2">/</span>
        <span className="text-heading">Compare Products</span>
      </nav>
      <h1 className="text-2xl font-bold text-heading mb-6">Compare Electronics</h1>
      <ProductCompareAI productIds={ids} />
    </div>
  )
}
