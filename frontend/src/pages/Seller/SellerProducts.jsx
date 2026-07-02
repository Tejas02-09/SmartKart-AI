import React, { useEffect, useState, useRef } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import ProductImage from '../../components/ProductImage'
import PageHeader from '../../components/ui/PageHeader'
import StatusBadge from '../../components/ui/StatusBadge'
import { extractProducts } from '../../utils/productHelpers'

const emptyForm = {
  name: '',
  brand: '',
  price: '',
  mrp: '',
  stock: '',
  description: '',
  highlights: '',
  category: '',
  newCategory: '',
  imageUrl: '',
  imgKey: ''
}

export default function SellerProducts() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef(null)

  const load = () => {
    setLoading(true)
    Promise.all([
      axios.get('/seller/products'),
      axios.get('/products/categories/list')
    ])
      .then(([pRes, cRes]) => {
        setProducts(pRes.data.products || [])
        setCategories(cRes.data.categories || [])
      })
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const resetForm = () => {
    setForm(emptyForm)
    setImageFile(null)
    setImagePreview('')
    setEditingId(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const openAdd = () => {
    resetForm()
    setShowForm(true)
  }

  const openEdit = (p) => {
    setForm({
      name: p.name,
      brand: p.brand || '',
      price: p.price,
      mrp: p.mrp || '',
      stock: p.stock,
      description: p.description || '',
      highlights: Array.isArray(p.highlights) ? p.highlights.join('\n') : '',
      category: p.category?.name || '',
      newCategory: '',
      imageUrl: Array.isArray(p.images) ? p.images[0] || '' : '',
      imgKey: p.imgKey || ''
    })
    setImageFile(null)
    setImagePreview(Array.isArray(p.images) ? p.images[0] : '')
    setEditingId(p._id)
    setShowForm(true)
    if (fileRef.current) fileRef.current.value = ''
  }

  const onFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5 MB')
      return
    }
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const uploadImageIfNeeded = async () => {
    if (!imageFile) return { imgKey: form.imgKey, imageUrl: form.imageUrl, imageExt: '' }

    const fd = new FormData()
    fd.append('image', imageFile)
    fd.append('name', form.name)
    if (form.imgKey) fd.append('slug', form.imgKey)

    const res = await axios.post('/seller/upload-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    const ext = res.data.filename?.match(/\.[^.]+$/)?.[0] || '.jpg'
    return { imgKey: res.data.imgKey, imageUrl: res.data.imageUrl, imageExt: ext }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const category = form.newCategory.trim() || form.category
      if (!category) {
        toast.error('Select or enter a category')
        setSaving(false)
        return
      }

      let imgKey = form.imgKey
      let images = form.imageUrl ? [form.imageUrl] : []
      let imageExt = ''

      if (imageFile) {
        const uploaded = await uploadImageIfNeeded()
        imgKey = uploaded.imgKey
        images = [uploaded.imageUrl]
        imageExt = uploaded.imageExt
      }

      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim(),
        price: Number(form.price),
        mrp: form.mrp ? Number(form.mrp) : undefined,
        stock: Number(form.stock),
        description: form.description.trim(),
        highlights: form.highlights,
        category,
        imgKey,
        images,
        imageExt
      }

      if (editingId) {
        await axios.put(`/seller/products/${editingId}`, payload)
        toast.success('Product updated')
      } else {
        await axios.post('/seller/products', payload)
        toast.success('Product submitted for admin approval!')
      }
      setShowForm(false)
      resetForm()
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product from the store?')) return
    try {
      await axios.delete(`/seller/products/${id}`)
      toast.success('Product deleted')
      load()
    } catch {
      toast.error('Delete failed')
    }
  }

  if (loading) return <LoadingSpinner label="Loading products..." />

  return (
    <div>
      <PageHeader
        title="My Listings"
        subtitle="Products require admin approval before appearing in the store"
        actions={
          <button type="button" onClick={openAdd} className="btn-primary text-sm">+ List Product</button>
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="form-panel">
          <h2 className="font-semibold text-lg mb-4 text-heading">{editingId ? 'Edit Listing' : 'New Listing'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label-field">Product Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="input-field" placeholder="Apple iPhone 15" />
            </div>
            <div>
              <label className="label-field">Brand</label>
              <input value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} className="input-field" placeholder="Apple, Samsung, Nike..." />
            </div>
            <div>
              <label className="label-field">Selling Price (₹) *</label>
              <input type="number" min="1" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required className="input-field" />
            </div>
            <div>
              <label className="label-field">MRP (₹)</label>
              <input type="number" min="1" value={form.mrp} onChange={e => setForm({ ...form, mrp: e.target.value })} className="input-field" placeholder="Original price for discount badge" />
            </div>
            <div>
              <label className="label-field">Stock *</label>
              <input type="number" min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} required className="input-field" />
            </div>
            <div>
              <label className="label-field">Category *</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value, newCategory: '' })} className="input-field">
                <option value="">Select category</option>
                {categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
              </select>
              <input value={form.newCategory} onChange={e => setForm({ ...form, newCategory: e.target.value, category: '' })} className="input-field mt-2" placeholder="Or type new category name" />
            </div>
            <div className="md:col-span-2">
              <label className="label-field">Description</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="input-field" rows={3} placeholder="Short product description for listing page" />
            </div>
            <div className="md:col-span-2">
              <label className="label-field">Highlights (one per line)</label>
              <textarea value={form.highlights} onChange={e => setForm({ ...form, highlights: e.target.value })} className="input-field" rows={3} placeholder="128GB Storage&#10;A16 Bionic chip&#10;48MP camera" />
            </div>
            <div className="md:col-span-2">
              <label className="label-field">Product Image</label>
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="flex-1 w-full space-y-2">
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFileChange} className="w-full text-sm" />
                  <input value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} className="input-field" placeholder="Or paste image URL (optional if uploading file)" />
                  <p className="text-xs text-muted">Upload JPG/PNG/WebP (max 5 MB). Saved to product catalog photos.</p>
                </div>
                {(imagePreview || form.imageUrl) && (
                  <div className="w-28 h-28 border border-gray-200 dark:border-slate-600 rounded-lg overflow-hidden bg-gray-50 dark:bg-slate-900 shrink-0">
                    <img src={imagePreview || form.imageUrl} alt="Preview" className="w-full h-full object-cover" onError={e => { e.target.style.display = 'none' }} />
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-2 mt-6">
            <button type="submit" disabled={saving} className="bg-primary-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-primary-700 disabled:opacity-50">
              {saving ? 'Saving…' : editingId ? 'Update Product' : 'Create Product'}
            </button>
            <button type="button" onClick={() => { setShowForm(false); resetForm() }} className="btn-outline text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="table-panel">
        <table className="portal-table">
          <thead>
            <tr>
              <th className="text-left p-3">Product</th>
              <th className="text-left p-3">Brand</th>
              <th className="text-left p-3">Category</th>
              <th className="text-left p-3">Price</th>
              <th className="text-left p-3">Stock</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p._id}>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <ProductImage product={p} imgClassName="w-12 h-12 object-cover rounded border" />
                    <span className="font-medium text-gray-900 dark:text-white">{p.name}</span>
                  </div>
                </td>
                <td className="p-3">{p.brand || '—'}</td>
                <td className="p-3">{p.category?.name || '—'}</td>
                <td className="p-3">
                  <span className="font-semibold">₹{p.price}</span>
                  {p.mrp > p.price && <span className="text-xs text-gray-400 line-through ml-1">₹{p.mrp}</span>}
                </td>
                <td className={`p-3 ${p.stock < 10 ? 'text-red-600 font-semibold' : ''}`}>{p.stock}</td>
                <td className="p-3">
                  <StatusBadge status={p.status || 'Pending'} />
                  {p.status === 'Rejected' && p.rejectionReason && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1 max-w-[180px]" title={p.rejectionReason}>Reason: {p.rejectionReason}</p>
                  )}
                </td>
                <td className="p-3 space-x-2 whitespace-nowrap">
                  <button onClick={() => openEdit(p)} className="text-primary-600 dark:text-primary-400 hover:underline font-medium">Edit</button>
                  <button onClick={() => handleDelete(p._id)} className="text-red-600 dark:text-red-400 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!products.length && (
          <p className="text-center text-muted py-8">No products yet. Click &quot;List Product&quot; to create one.</p>
        )}
      </div>
    </div>
  )
}
