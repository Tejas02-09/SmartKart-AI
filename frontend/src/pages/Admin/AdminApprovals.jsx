import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import ProductImage from '../../components/ProductImage'
import PageHeader from '../../components/ui/PageHeader'
import StatusBadge from '../../components/ui/StatusBadge'

export default function AdminApprovals() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [rejectId, setRejectId] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(null)
  const [preview, setPreview] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const load = () => {
    setLoading(true)
    axios.get('/admin/pending-products')
      .then(r => setProducts(r.data.products || []))
      .catch(() => toast.error('Failed to load pending products'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const openPreview = async (id) => {
    setPreviewLoading(true)
    try {
      const r = await axios.get(`/admin/products/${id}/review`)
      setPreview(r.data)
    } catch {
      toast.error('Could not load product details')
    } finally {
      setPreviewLoading(false)
    }
  }

  const approve = async (id) => {
    setBusy(id)
    try {
      await axios.put(`/admin/products/${id}/approve`)
      toast.success('Product approved — now visible to customers')
      setPreview(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approve failed')
    } finally {
      setBusy(null)
    }
  }

  const reject = async (e) => {
    e.preventDefault()
    if (!reason.trim()) return toast.error('Rejection reason is required')
    setBusy(rejectId)
    try {
      await axios.put(`/admin/products/${rejectId}/reject`, { rejectionReason: reason })
      toast.success('Product rejected — seller notified')
      setRejectId(null)
      setReason('')
      setPreview(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reject failed')
    } finally {
      setBusy(null)
    }
  }

  if (loading) return <LoadingSpinner label="Loading approval queue..." />

  const p = preview?.product

  return (
    <div>
      <PageHeader
        title="Product Approval Queue"
        subtitle={`${products.length} product${products.length !== 1 ? 's' : ''} awaiting review`}
      />

      {rejectId && (
        <form onSubmit={reject} className="card p-4 mb-6 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
          <p className="text-sm font-medium mb-2">Rejection reason (required — shown to seller)</p>
          <textarea value={reason} onChange={e => setReason(e.target.value)} required className="input-field mb-3" rows={3} placeholder="e.g. Product images do not match title. Please upload clear photos on white background." />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700">Confirm Reject</button>
            <button type="button" onClick={() => { setRejectId(null); setReason('') }} className="btn-outline text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {products.map(prod => (
          <div key={prod._id} className="card p-4 flex flex-col md:flex-row gap-4">
            <ProductImage product={prod} imgClassName="w-24 h-24 object-cover rounded-lg border shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-lg">{prod.name}</h3>
                <StatusBadge status="Pending" />
              </div>
              <p className="text-sm text-gray-500 dark:text-slate-400">Seller: {prod.seller?.shopName || prod.seller?.name} · {prod.seller?.email}</p>
              <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">{prod.category?.name} · ₹{prod.price?.toLocaleString('en-IN')} · Stock: {prod.stock}</p>
              <p className="text-xs text-gray-400 mt-1">Submitted {new Date(prod.createdAt).toLocaleString()}</p>
            </div>
            <div className="flex md:flex-col gap-2 shrink-0">
              <button type="button" onClick={() => openPreview(prod._id)} className="btn-outline text-sm">View Details</button>
              <button disabled={busy === prod._id} onClick={() => approve(prod._id)} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-emerald-700 disabled:opacity-50">Approve</button>
              <button disabled={busy === prod._id} onClick={() => setRejectId(prod._id)} className="border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg text-sm hover:bg-red-50 dark:hover:bg-red-950/30">Reject</button>
            </div>
          </div>
        ))}
        {!products.length && (
          <div className="card p-16 text-center text-gray-500 dark:text-slate-400">No products pending approval.</div>
        )}
      </div>

      {(preview || previewLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => !previewLoading && setPreview(null)}>
          <div className="card max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            {previewLoading ? (
              <LoadingSpinner label="Loading product..." />
            ) : p && (
              <>
                <div className="flex justify-between items-start gap-4 mb-6">
                  <div>
                    <h2 className="text-xl font-bold">{p.name}</h2>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">{p.brand} · {p.category?.name}</p>
                  </div>
                  <button type="button" onClick={() => setPreview(null)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-wrap gap-2">
                    {(p.images?.length ? p.images : [null]).map((img, i) => (
                      <ProductImage key={i} product={{ ...p, images: img ? [img] : [] }} imgClassName="w-28 h-28 object-cover rounded-lg border" />
                    ))}
                  </div>
                  <div className="space-y-3 text-sm">
                    <p><span className="text-muted">Price:</span> <strong className="text-heading">₹{p.price?.toLocaleString('en-IN')}</strong> {p.mrp && <span className="line-through text-muted ml-2">₹{p.mrp}</span>}</p>
                    <p><span className="text-muted">Stock:</span> <span className="text-gray-800 dark:text-slate-200">{p.stock}</span></p>
                    <p><span className="text-muted">Discount:</span> <span className="text-gray-800 dark:text-slate-200">{p.discount ? `${p.discount}%` : '—'}</span></p>
                    <div>
                      <p className="text-muted mb-1">Seller</p>
                      <p className="font-medium text-heading">{p.seller?.shopName || p.seller?.name}</p>
                      <p className="text-gray-400">{p.seller?.email}</p>
                      {preview.sellerRating?.count > 0 && (
                        <p className="text-amber-600 mt-1">Seller rating: {preview.sellerRating.average} ({preview.sellerRating.count} reviews)</p>
                      )}
                    </div>
                  </div>
                </div>
                {p.description && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-gray-500 mb-1">Description</p>
                    <p className="text-sm text-gray-700 dark:text-slate-300">{p.description}</p>
                  </div>
                )}
                {p.highlights?.length > 0 && (
                  <ul className="mt-3 list-disc list-inside text-sm text-gray-600 dark:text-slate-400">
                    {p.highlights.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                )}
                {p.aiValidation && (
                  <div className="mt-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <p className="text-sm font-semibold text-heading">AI Validation Report</p>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        p.aiValidation.approvalRecommendation === 'approve' ? 'bg-emerald-100 text-emerald-700' :
                        p.aiValidation.approvalRecommendation === 'reject' ? 'bg-red-100 text-red-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {p.aiValidation.approvalRecommendation?.toUpperCase()} · {p.aiValidation.qualityScore}/100
                      </span>
                    </div>
                    {p.aiValidation.validationReport?.issues?.length > 0 && (
                      <ul className="text-xs text-red-600 dark:text-red-400 list-disc list-inside mb-2">
                        {p.aiValidation.validationReport.issues.map((issue, i) => <li key={i}>{issue}</li>)}
                      </ul>
                    )}
                    {p.aiValidation.validationReport?.warnings?.length > 0 && (
                      <ul className="text-xs text-amber-700 dark:text-amber-400 list-disc list-inside">
                        {p.aiValidation.validationReport.warnings.map((w, i) => <li key={i}>{w}</li>)}
                      </ul>
                    )}
                    {!p.aiValidation.validationReport?.issues?.length && !p.aiValidation.validationReport?.warnings?.length && (
                      <p className="text-xs text-emerald-600">All automated checks passed.</p>
                    )}
                  </div>
                )}
                <div className="flex gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-slate-800">
                  <button onClick={() => approve(p._id)} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm">Approve</button>
                  <button onClick={() => { setRejectId(p._id); setPreview(null) }} className="border border-red-300 text-red-600 px-4 py-2 rounded-lg text-sm">Reject</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
