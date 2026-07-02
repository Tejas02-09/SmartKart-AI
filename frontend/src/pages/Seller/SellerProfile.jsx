import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'
import StatusBadge from '../../components/ui/StatusBadge'

const empty = {
  shopName: '', shopDescription: '', shopLogo: '', shopBanner: '',
  gstNumber: '', phoneNumber: '',
  businessAddress: { line1: '', city: '', state: '', postalCode: '', country: 'India' }
}

export default function SellerProfile() {
  const [form, setForm] = useState(empty)
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    axios.get('/seller/profile')
      .then(r => {
        const p = r.data.profile || {}
        setForm({
          shopName: p.shopName || '',
          shopDescription: p.shopDescription || '',
          shopLogo: p.shopLogo || '',
          shopBanner: p.shopBanner || '',
          gstNumber: p.gstNumber || '',
          phoneNumber: p.phoneNumber || '',
          businessAddress: p.businessAddress || empty.businessAddress
        })
        setMeta(p)
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const r = await axios.put('/seller/profile', form)
      toast.success('Shop profile saved')
      setMeta(r.data.profile)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading shop profile..." />

  return (
    <div>
      <PageHeader title="Shop Profile" subtitle="Your business identity on SmartCart marketplace" />

      <div className="card p-5 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          {form.shopLogo ? (
            <img src={form.shopLogo} alt="" className="w-16 h-16 rounded-xl object-cover border border-gray-200 dark:border-slate-600" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center text-primary-600 dark:text-primary-400 font-bold text-xl">
              {(form.shopName || 'S')[0]}
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold text-heading">{form.shopName || 'Your Shop'}</h2>
            <div className="flex flex-wrap gap-2 mt-1">
              {meta?.isVerified && <StatusBadge status="Approved" />}
              <span className="text-xs text-muted">{meta?.yearsSelling || 1}+ years on platform</span>
              {meta?.rating?.count > 0 && (
                <span className="text-xs text-amber-600 dark:text-amber-400">Rating {meta.rating.average} ({meta.rating.count})</span>
              )}
            </div>
          </div>
        </div>
        {form.shopBanner && (
          <img src={form.shopBanner} alt="" className="mt-4 w-full h-32 object-cover rounded-xl border border-gray-200 dark:border-slate-700" />
        )}
      </div>

      <form onSubmit={handleSubmit} className="form-panel">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label-field">Business / Shop Name *</label>
            <input required value={form.shopName} onChange={e => setForm({ ...form, shopName: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-field">Phone</label>
            <input value={form.phoneNumber} onChange={e => setForm({ ...form, phoneNumber: e.target.value })} className="input-field" placeholder="+91..." />
          </div>
          <div>
            <label className="label-field">GST Number (optional)</label>
            <input value={form.gstNumber} onChange={e => setForm({ ...form, gstNumber: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-field">Shop Logo URL</label>
            <input value={form.shopLogo} onChange={e => setForm({ ...form, shopLogo: e.target.value })} className="input-field" placeholder="https://..." />
          </div>
          <div className="md:col-span-2">
            <label className="label-field">Shop Banner URL</label>
            <input value={form.shopBanner} onChange={e => setForm({ ...form, shopBanner: e.target.value })} className="input-field" placeholder="https://..." />
          </div>
          <div className="md:col-span-2">
            <label className="label-field">About Shop</label>
            <textarea value={form.shopDescription} onChange={e => setForm({ ...form, shopDescription: e.target.value })} className="input-field" rows={3} />
          </div>
          <div className="md:col-span-2">
            <p className="label-field mb-2">Business Address</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input value={form.businessAddress.line1} onChange={e => setForm({ ...form, businessAddress: { ...form.businessAddress, line1: e.target.value } })} className="input-field md:col-span-2" placeholder="Street address" />
              <input value={form.businessAddress.city} onChange={e => setForm({ ...form, businessAddress: { ...form.businessAddress, city: e.target.value } })} className="input-field" placeholder="City" />
              <input value={form.businessAddress.state} onChange={e => setForm({ ...form, businessAddress: { ...form.businessAddress, state: e.target.value } })} className="input-field" placeholder="State" />
              <input value={form.businessAddress.postalCode} onChange={e => setForm({ ...form, businessAddress: { ...form.businessAddress, postalCode: e.target.value } })} className="input-field" placeholder="PIN" />
              <input value={form.businessAddress.country} onChange={e => setForm({ ...form, businessAddress: { ...form.businessAddress, country: e.target.value } })} className="input-field" placeholder="Country" />
            </div>
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary text-sm mt-6">{saving ? 'Saving...' : 'Save Profile'}</button>
      </form>
    </div>
  )
}