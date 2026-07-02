import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'

const emptyForm = {
  code: '',
  description: '',
  type: 'percent',
  value: '',
  minCart: '',
  maxDiscount: '',
  expiresAt: ''
}

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    axios.get('/admin/coupons')
      .then(r => setCoupons(r.data.coupons || []))
      .catch(() => toast.error('Failed to load coupons'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await axios.post('/admin/coupons', {
        ...form,
        value: Number(form.value),
        minCart: Number(form.minCart) || 0,
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        expiresAt: form.expiresAt || null
      })
      toast.success('Coupon created')
      setForm(emptyForm)
      setShowForm(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Create failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this coupon?')) return
    try {
      await axios.delete(`/admin/coupons/${id}`)
      toast.success('Coupon deleted')
      load()
    } catch {
      toast.error('Delete failed')
    }
  }

  if (loading) return <LoadingSpinner label="Loading coupons..." />

  return (
    <div>
      <PageHeader
        title="Promo Coupons"
        subtitle="Create discount codes customers apply at checkout"
        actions={
          <button onClick={() => setShowForm(!showForm)} className="btn-primary text-sm">+ New Coupon</button>
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="form-panel grid grid-cols-1 md:grid-cols-2 gap-3">
          <input required placeholder="Code (e.g. SMART10)" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input-field uppercase" />
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="select-field">
            <option value="percent">Percentage off</option>
            <option value="fixed">Fixed amount off (₹)</option>
          </select>
          <input required type="number" placeholder={form.type === 'percent' ? 'Discount %' : 'Discount ₹'} value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} className="input-field" />
          <input type="number" placeholder="Min cart (₹)" value={form.minCart} onChange={e => setForm({ ...form, minCart: e.target.value })} className="input-field" />
          {form.type === 'percent' && (
            <input type="number" placeholder="Max discount cap (₹)" value={form.maxDiscount} onChange={e => setForm({ ...form, maxDiscount: e.target.value })} className="input-field" />
          )}
          <input type="date" value={form.expiresAt} onChange={e => setForm({ ...form, expiresAt: e.target.value })} className="input-field" />
          <input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="input-field md:col-span-2" />
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary text-sm disabled:opacity-50">{saving ? 'Creating…' : 'Create Coupon'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="table-panel">
        <table className="portal-table">
          <thead>
            <tr>
              <th className="text-left p-3">Code</th>
              <th className="text-left p-3">Discount</th>
              <th className="text-left p-3">Min Cart</th>
              <th className="text-left p-3">Used</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map(c => (
              <tr key={c._id}>
                <td className="p-3">
                  <span className="font-mono font-bold text-primary-600 dark:text-primary-400">{c.code}</span>
                  {c.description && <p className="text-xs text-muted">{c.description}</p>}
                </td>
                <td className="p-3">{c.type === 'percent' ? `${c.value}%` : `₹${c.value}`}</td>
                <td className="p-3">₹{c.minCart || 0}</td>
                <td className="p-3">{c.usedCount || 0}×</td>
                <td className="p-3">
                  <button onClick={() => handleDelete(c._id)} className="text-red-600 dark:text-red-400 hover:underline text-sm">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!coupons.length && (
          <p className="text-center text-muted py-8">No coupons yet. Create one above.</p>
        )}
      </div>
    </div>
  )
}
